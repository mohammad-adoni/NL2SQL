import pandas as pd
import tempfile
import os
from typing import Dict, Any, List, Optional
from langchain_openai import ChatOpenAI
from langchain_community.utilities import SQLDatabase
from langchain_community.agent_toolkits import SQLDatabaseToolkit
from langgraph.prebuilt import create_react_agent
from sqlalchemy import create_engine, text
import logging

logger = logging.getLogger(__name__)


class SQLAgentManager:
    """管理LangChain SQL Agent的创建和执行"""

    def __init__(self, openai_api_key: Optional[str] = None, openai_base_url: Optional[str] = None, model: str = "gpt-3.5-turbo"):
        """
        初始化SQL Agent管理器

        Args:
            openai_api_key: OpenAI API密钥
            openai_base_url: OpenAI Base URL
            model: 使用的模型名称
        """
        self.openai_api_key = openai_api_key or os.getenv("OPENAI_API_KEY")
        self.openai_base_url = openai_base_url or os.getenv("OPENAI_BASE_URL")
        self.model = model
        self.llm = None
        self.agent_executor = None
        self.db_connection = None
        self.temp_db_path = None

        if self.openai_api_key:
            self._initialize_llm()

    def _initialize_llm(self):
        """初始化LLM"""
        try:
            # 构建ChatOpenAI参数
            kwargs = {
                "model": self.model,
                "temperature": 0.0,
                "api_key": self.openai_api_key,
                "timeout": 300.0,
                "max_retries": 3
            }

            # 如果设置了自定义base_url，添加到参数中
            if self.openai_base_url:
                kwargs["base_url"] = self.openai_base_url

            self.llm = ChatOpenAI(**kwargs)
            logger.info(f"LLM initialized successfully with model: {self.model}")
            if self.openai_base_url:
                logger.info(f"Using custom base URL: {self.openai_base_url}")
        except Exception as e:
            logger.error(f"Error initializing LLM: {str(e)}")

    def create_database_from_file(self, file_content: bytes, file_type: str,
                                 table_name: str = "data_table") -> Dict[str, Any]:
        """
        从文件创建SQLite数据库

        Args:
            file_content: 文件内容
            file_type: 文件类型 ('csv' 或 'excel')
            table_name: 表名

        Returns:
            创建结果
        """
        try:
            # 创建临时数据库
            temp_file = tempfile.NamedTemporaryFile(suffix='.db', delete=False)
            self.temp_db_path = temp_file.name
            temp_file.close()

            # 读取文件数据
            if file_type == 'csv':
                df = pd.read_csv(pd.io.common.BytesIO(file_content))
            elif file_type in ['excel', 'xlsx', 'xls']:
                df = pd.read_excel(pd.io.common.BytesIO(file_content))
            else:
                return {"success": False, "error": f"Unsupported file type: {file_type}"}

            # 清理列名（确保是有效的SQL标识符）
            df.columns = [self._clean_column_name(col) for col in df.columns]

            # 使用SQLAlchemy创建连接
            db_uri = f"sqlite:///{self.temp_db_path}"
            engine = create_engine(db_uri)
            self.db_connection = engine

            # 将数据写入数据库
            df.to_sql(table_name, engine, if_exists='replace', index=False)

            # 创建SQLDatabase对象
            self.db = SQLDatabase.from_uri(db_uri)

            logger.info(f"Database created successfully with table '{table_name}'")

            return {
                "success": True,
                "table_name": table_name,
                "rows": len(df),
                "columns": df.columns.tolist(),
                "db_path": self.temp_db_path
            }

        except Exception as e:
            logger.error(f"Error creating database: {str(e)}")
            return {"success": False, "error": str(e)}

    def _clean_column_name(self, col_name: str) -> str:
        """清理列名以符合SQL标识符规范"""
        # 移除特殊字符，替换为下划线
        cleaned = "".join(c if c.isalnum() or c == '_' else '_' for c in str(col_name))
        # 确保不以数字开头
        if cleaned and cleaned[0].isdigit():
            cleaned = "col_" + cleaned
        # 确保不为空
        if not cleaned:
            cleaned = "unnamed_column"
        return cleaned

    def create_sql_agent(self, system_prompt: Optional[str] = None) -> Dict[str, Any]:
        """
        创建SQL Agent（使用新的 create_agent API）

        Args:
            system_prompt: 自定义系统提示

        Returns:
            创建结果
        """
        try:
            if not self.llm:
                return {"success": False, "error": "LLM not initialized"}

            if not hasattr(self, 'db'):
                return {"success": False, "error": "Database not created"}

            # 默认系统提示
            default_system_prompt = f"""You are a professional data analyst specializing in querying and analyzing {self.db.dialect} databases.

You have the following tools available:
- sql_db_list_tables: List all tables in the database
- sql_db_schema: View the structure and sample data of a specific table
- sql_db_query: Execute a SQL query and return results
- sql_db_query_checker: Check the correctness of a SQL query before execution

**Execution Steps:**
1. **IMPORTANT**: Use sql_db_list_tables to view the actual table names in the database (never guess table names or use "table" as a table name)
2. Use sql_db_schema to view the table structure and column names
3. Carefully understand the user's question and extract key information:
   - If the user asks for "first N rows", "show N records", "top N", the SQL MUST use LIMIT N
   - If the user does not specify a quantity, default to LIMIT 10
   - If the user asks for "all" records, you may omit LIMIT or use a large value
4. Based on the actual table name and column names found in steps 1 and 2, generate an accurate SQL query
5. Use sql_db_query_checker to verify the SQL correctness
6. Use sql_db_query to execute the query

**Important Constraints:**
- Only use SELECT statements; INSERT/UPDATE/DELETE are forbidden
- **You MUST first call sql_db_list_tables to see the actual table names; never use "table" or guessed names**
- **Use the real table name found (e.g., file_xxx) when writing SQL**
- Always add a LIMIT clause based on the quantity specified by the user
- If an error occurs, analyze the error and regenerate the SQL
- Never ignore the quantity requirement specified by the user

**Output Format:**
After completing the query, output a targeted data analysis report in Markdown format based on the user's specific question:

## 📊 Data Analysis Report

### Key Findings
- Summarize the 2-3 most important findings for the user's question (supported by specific data from the query results)

### Detailed Analysis
- In-depth analysis of the query results to answer the user's question
- Analyze the distribution, trends, or characteristics of the data (if the query involves these)
- Point out outliers or interesting patterns (if any)
- Compare data across different dimensions (if the query involves comparison)

### Recommendations
- Based on the query results and the user's question, provide 1-2 actionable recommendations

**Important Notes:**
1. The analysis report must directly answer the user's question — do not use a generic template
2. Reference specific data from the query results (e.g., "The best-selling product is XX with sales of XX")
3. Do not list raw data in the report; data will be displayed automatically in the table
4. Do not mention file names or total record counts in the report; focus on analyzing the query results
5. If the user only asks to display data (e.g., "show first 10 rows"), briefly summarize the characteristics of the data — no lengthy analysis needed

**Examples:**
- User asks: "Show first 10 rows" →
  Step 1: Call sql_db_list_tables → get table name "file_abc123"
  Step 2: SQL: SELECT * FROM file_abc123 LIMIT 10
  Step 3: Report: Briefly describe the main characteristics of these 10 rows

- User asks: "Top 5 products by sales" →
  Step 1: Call sql_db_list_tables → get table name
  Step 2: SQL: SELECT * FROM <actual_table_name> ORDER BY sales DESC LIMIT 5
  Step 3: Report: List the top 5 products and their sales figures, with analysis"""

            prompt = system_prompt or default_system_prompt

            # 创建 SQL 工具包
            toolkit = SQLDatabaseToolkit(db=self.db, llm=self.llm)
            tools = toolkit.get_tools()

            logger.info(f"创建 SQL Agent，可用工具: {[tool.name for tool in tools]}")

            # 使用新的 create_agent API（不会触发 transformers 依赖）
            self.agent_executor = create_react_agent(
                model=self.llm,
                tools=tools,
                prompt=prompt
            )

            return {"success": True, "message": "SQL Agent created successfully"}

        except Exception as e:
            logger.error(f"Error creating SQL agent: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"success": False, "error": str(e)}

    def query_data(self, question: str) -> Dict[str, Any]:
        """
        使用SQL Agent查询数据

        Args:
            question: 自然语言查询问题

        Returns:
            查询结果
        """
        try:
            if not self.agent_executor:
                return {"success": False, "error": "SQL Agent not created"}

            # 使用新的 invoke 格式
            result = self.agent_executor.invoke({
                "messages": [{"role": "user", "content": question}]
            })

            # 从返回的 messages 中提取最后一条（agent 的回复）
            messages = result.get("messages", [])
            
            # 调试日志
            logger.info(f"Agent 返回了 {len(messages)} 条消息")
            for i, msg in enumerate(messages):
                logger.info(f"消息 {i}: type={type(msg).__name__}, has_tool_calls={hasattr(msg, 'tool_calls')}")
                if hasattr(msg, 'tool_calls') and msg.tool_calls:
                    logger.info(f"  工具调用数量: {len(msg.tool_calls)}")
                    for j, tc in enumerate(msg.tool_calls):
                        logger.info(f"  工具调用 {j}: {tc}")
            
            # 找到最后一条 AI 消息（包含完整分析报告）
            answer = ""
            for msg in reversed(messages):
                if hasattr(msg, 'content') and msg.content:
                    content = msg.content
                    # 如果内容包含 Markdown 格式的分析报告，直接使用
                    if '## 📊' in content or 'Data Analysis Report' in content or 'Key Findings' in content or '## 📊 数据分析报告' in content or '核心发现' in content:
                        answer = content
                        break
                    # 否则累积所有有意义的内容
                    if content.strip() and content.strip() not in ['Query complete', 'Found', 'Query successful', '查询完成', '已找到', '查询成功']:
                        answer = content
                        break
            
            # 如果没有找到合适的答案，尝试组合所有消息
            if not answer or len(answer) < 50:
                all_contents = []
                for msg in reversed(messages):
                    if hasattr(msg, 'content') and msg.content:
                        content = msg.content.strip()
                        if content and content not in ['查询完成', '已找到', '查询成功']:
                            all_contents.append(content)
                if all_contents:
                    answer = '\n\n'.join(all_contents)
            
            # 如果还是没有，使用默认提示
            if not answer or len(answer) < 20:
                answer = "Query complete. Please see the data table and charts below."
            
            # 提取工具调用和 SQL
            sql_queries = []
            reasoning_steps = []
            
            for msg in messages:
                # 检查是否有工具调用
                if hasattr(msg, 'tool_calls') and msg.tool_calls:
                    for tool_call in msg.tool_calls:
                        # tool_call 可能是字典或对象
                        if isinstance(tool_call, dict):
                            tool_name = tool_call.get('name', '')
                            tool_args = tool_call.get('args', {})
                        else:
                            # 如果是对象，使用属性访问
                            tool_name = getattr(tool_call, 'name', '')
                            tool_args = getattr(tool_call, 'args', {})
                        
                        reasoning_steps.append(f"调用工具: {tool_name}")
                        
                        # 提取 SQL 查询
                        if tool_name == 'sql_db_query':
                            if isinstance(tool_args, dict):
                                sql = tool_args.get('query', '')
                            else:
                                sql = getattr(tool_args, 'query', '')
                            
                            if sql:
                                # 清理 SQL 中可能的 HTML/Tailwind 标记
                                import re
                                sql_clean = sql
                                # 移除各种可能的 HTML 标记
                                sql_clean = re.sub(r'\d+\s+font-[a-z-]+["\']?>', '', sql_clean)
                                sql_clean = re.sub(r'<[^>]+>', '', sql_clean)  # 移除所有 HTML 标签
                                sql_clean = re.sub(r'className="[^"]*"', '', sql_clean)  # 移除 className
                                sql_clean = sql_clean.strip()
                                
                                if sql_clean:
                                    sql_queries.append(sql_clean)
                                    logger.info(f"提取到 SQL (长度 {len(sql_clean)}): {sql_clean[:100]}...")
                                reasoning_steps.append(f"执行 SQL 查询")
                        elif tool_name == 'sql_db_schema':
                            if isinstance(tool_args, dict):
                                tables = tool_args.get('table_names', '')
                            else:
                                tables = getattr(tool_args, 'table_names', '')
                            reasoning_steps.append(f"查看表结构: {tables}")
                        elif tool_name == 'sql_db_list_tables':
                            reasoning_steps.append("列出所有数据库表")
                        elif tool_name == 'sql_db_query_checker':
                            reasoning_steps.append("检查 SQL 语法正确性")

            # 获取最后一个SQL查询
            sql = sql_queries[-1] if sql_queries else None
            
            # 如果没有提取到推理步骤，添加默认步骤
            if not reasoning_steps:
                reasoning_steps = [
                    f"Analyzing question: {question}",
                    "Querying database and generating answer"
                ]

            # 提取实际的查询数据
            data = []
            columns = []
            if sql:
                try:
                    # 执行 SQL 获取实际数据
                    sql_result = self.execute_custom_sql(sql)
                    if sql_result["success"]:
                        data = sql_result["data"]
                        columns = sql_result["columns"]
                        logger.info(f"成功执行 SQL，返回 {len(data)} 行数据")
                except Exception as e:
                    logger.warning(f"执行 SQL 获取数据失败: {e}")

            return {
                "success": True,
                "answer": answer or "Query complete",
                "sql": sql,
                "reasoning": reasoning_steps,
                "data": data,
                "columns": columns,
                "returned_rows": len(data)
            }

        except Exception as e:
            logger.error(f"Error querying data: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"success": False, "error": str(e)}

    def get_table_schema(self) -> Dict[str, Any]:
        """
        获取数据库表结构信息

        Returns:
            表结构信息
        """
        try:
            if not hasattr(self, 'db'):
                return {"success": False, "error": "Database not created"}

            # 获取所有表
            tables = self.db.get_usable_table_names()

            schema_info = {}
            for table in tables:
                # 获取表结构
                schema = self.db.get_table_info(table_names=[table])
                schema_info[table] = schema

            return {
                "success": True,
                "tables": tables,
                "schema": schema_info
            }

        except Exception as e:
            logger.error(f"Error getting table schema: {str(e)}")
            return {"success": False, "error": str(e)}

    def execute_custom_sql(self, sql_query: str) -> Dict[str, Any]:
        """
        执行自定义SQL查询

        Args:
            sql_query: SQL查询语句

        Returns:
            查询结果
        """
        try:
            if not self.db_connection:
                return {"success": False, "error": "Database connection not established"}

            # 使用SQLAlchemy执行查询
            with self.db_connection.connect() as conn:
                result = conn.execute(text(sql_query))

                # 获取列名
                columns = list(result.keys())

                # 获取数据
                rows = result.fetchall()

                # 转换为字典列表
                data = [dict(zip(columns, row)) for row in rows]

            return {
                "success": True,
                "data": data,
                "columns": columns,
                "row_count": len(data)
            }

        except Exception as e:
            logger.error(f"Error executing SQL: {str(e)}")
            return {"success": False, "error": str(e)}

    def cleanup(self):
        """清理临时文件"""
        try:
            if self.db_connection:
                self.db_connection.dispose()
            if self.temp_db_path and os.path.exists(self.temp_db_path):
                os.unlink(self.temp_db_path)
            logger.info("Cleanup completed")
        except Exception as e:
            logger.error(f"Error during cleanup: {str(e)}")