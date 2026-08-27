// Mock data service
export interface DataSource {
  id: string;
  name: string;
  type: 'mysql' | 'postgresql' | 'oracle' | 'sqlserver';
  host: string;
  status: 'connected' | 'disconnected';
  tables: TableInfo[];
}

export interface TableInfo {
  name: string;
  rowCount: number;
  columns: ColumnInfo[];
  tableName?: string; // Actual database table name
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  isPrimaryKey: boolean;
}

export interface QueryResult {
  columns: { name: string; type: string }[];
  rows: Record<string, any>[];
  executionTime: number;
  totalRows: number;
}

// Mock data sources
const mockDataSources: DataSource[] = [
  {
    id: '1',
    name: 'ERP Production Database',
    type: 'mysql',
    host: '192.168.1.100',
    status: 'connected',
    tables: [
      {
        name: 'Products',
        rowCount: 1250,
        columns: [
          { name: 'product_id', type: 'INT', nullable: false, isPrimaryKey: true },
          { name: 'name', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
          { name: 'category', type: 'VARCHAR', nullable: true, isPrimaryKey: false },
          { name: 'price', type: 'DECIMAL', nullable: false, isPrimaryKey: false },
          { name: 'stock', type: 'INT', nullable: false, isPrimaryKey: false },
        ]
      },
      {
        name: 'Orders',
        rowCount: 5480,
        columns: [
          { name: 'order_id', type: 'INT', nullable: false, isPrimaryKey: true },
          { name: 'product_id', type: 'INT', nullable: false, isPrimaryKey: false },
          { name: 'customer_id', type: 'INT', nullable: false, isPrimaryKey: false },
          { name: 'quantity', type: 'INT', nullable: false, isPrimaryKey: false },
          { name: 'total_amount', type: 'DECIMAL', nullable: false, isPrimaryKey: false },
          { name: 'order_date', type: 'DATETIME', nullable: false, isPrimaryKey: false },
        ]
      },
      {
        name: 'Customers',
        rowCount: 892,
        columns: [
          { name: 'customer_id', type: 'INT', nullable: false, isPrimaryKey: true },
          { name: 'name', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
          { name: 'email', type: 'VARCHAR', nullable: true, isPrimaryKey: false },
          { name: 'phone', type: 'VARCHAR', nullable: true, isPrimaryKey: false },
          { name: 'city', type: 'VARCHAR', nullable: true, isPrimaryKey: false },
        ]
      }
    ]
  },
  {
    id: '2',
    name: 'Sales Analytics DB',
    type: 'postgresql',
    host: '192.168.1.101',
    status: 'connected',
    tables: [
      {
        name: 'Sales2023',
        rowCount: 15680,
        columns: [
          { name: 'id', type: 'SERIAL', nullable: false, isPrimaryKey: true },
          { name: 'region', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
          { name: 'product', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
          { name: 'sales_amount', type: 'NUMERIC', nullable: false, isPrimaryKey: false },
          { name: 'month', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
        ]
      },
      {
        name: 'Targets2024',
        rowCount: 48,
        columns: [
          { name: 'target_id', type: 'SERIAL', nullable: false, isPrimaryKey: true },
          { name: 'product_category', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
          { name: 'target_amount', type: 'NUMERIC', nullable: false, isPrimaryKey: false },
          { name: 'quarter', type: 'VARCHAR', nullable: false, isPrimaryKey: false },
        ]
      }
    ]
  },
  {
    id: '3',
    name: 'Log Database',
    type: 'oracle',
    host: '192.168.1.102',
    status: 'disconnected',
    tables: []
  }
];

// Mock query results
const mockQueryResults: Record<string, QueryResult> = {
  'top10': {
    columns: [
      { name: 'Product Name', type: 'VARCHAR' },
      { name: 'Sales Volume', type: 'INT' },
      { name: 'Sales Amount', type: 'DECIMAL' }
    ],
    rows: [
      { 'Product Name': 'iPhone 15 Pro', 'Sales Volume': 1250, 'Sales Amount': 1498800 },
      { 'Product Name': 'MacBook Air M2', 'Sales Volume': 890, 'Sales Amount': 1078000 },
      { 'Product Name': 'iPad Pro 12.9', 'Sales Volume': 756, 'Sales Amount': 907200 },
      { 'Product Name': 'AirPods Pro 2', 'Sales Volume': 2340, 'Sales Amount': 702000 },
      { 'Product Name': 'Apple Watch Series 9', 'Sales Volume': 1120, 'Sales Amount': 560000 },
      { 'Product Name': 'Mac mini M2', 'Sales Volume': 450, 'Sales Amount': 399600 },
      { 'Product Name': 'Magic Keyboard', 'Sales Volume': 680, 'Sales Amount': 272000 },
      { 'Product Name': 'Apple TV 4K', 'Sales Volume': 320, 'Sales Amount': 96000 },
      { 'Product Name': 'HomePod mini', 'Sales Volume': 560, 'Sales Amount': 112000 },
      { 'Product Name': 'AirTag 4-Pack', 'Sales Volume': 1890, 'Sales Amount': 56700 }
    ],
    executionTime: 125,
    totalRows: 10
  },
  'monthly': {
    columns: [
      { name: 'Month', type: 'VARCHAR' },
      { name: 'Orders', type: 'INT' },
      { name: 'Revenue', type: 'DECIMAL' },
      { name: 'Avg Order Value', type: 'DECIMAL' }
    ],
    rows: [
      { 'Month': '2024-01', 'Orders': 450, 'Revenue': 234500, 'Avg Order Value': 521.11 },
      { 'Month': '2024-02', 'Orders': 380, 'Revenue': 198300, 'Avg Order Value': 521.84 },
      { 'Month': '2024-03', 'Orders': 520, 'Revenue': 287600, 'Avg Order Value': 553.08 },
      { 'Month': '2024-04', 'Orders': 490, 'Revenue': 265400, 'Avg Order Value': 541.63 },
      { 'Month': '2024-05', 'Orders': 580, 'Revenue': 312500, 'Avg Order Value': 538.79 },
      { 'Month': '2024-06', 'Orders': 620, 'Revenue': 356800, 'Avg Order Value': 575.48 },
      { 'Month': '2024-07', 'Orders': 590, 'Revenue': 328900, 'Avg Order Value': 557.46 },
      { 'Month': '2024-08', 'Orders': 640, 'Revenue': 378200, 'Avg Order Value': 590.94 },
      { 'Month': '2024-09', 'Orders': 710, 'Revenue': 425600, 'Avg Order Value': 599.44 },
      { 'Month': '2024-10', 'Orders': 680, 'Revenue': 398700, 'Avg Order Value': 586.33 },
      { 'Month': '2024-11', 'Orders': 750, 'Revenue': 456800, 'Avg Order Value': 609.07 },
      { 'Month': '2024-12', 'Orders': 820, 'Revenue': 512300, 'Avg Order Value': 624.76 }
    ],
    executionTime: 89,
    totalRows: 12
  }
};

// API mock functions
export const mockApi = {
  // Get all data sources (loaded directly from backend)
  async getDataSources(): Promise<DataSource[]> {
    try {
      // Fetch data sources from real backend
      const response = await fetch('/api/datasources');
      const data = await response.json();

      if (data.success && data.sources) {
        // Convert backend data sources to frontend format, grouped by source
        const allDataSources: DataSource[] = [];

        // Group by source
        const sourceGroups: Record<string, any[]> = {};
        data.sources.forEach((source: any) => {
          const groupKey = source.source;
          if (!sourceGroups[groupKey]) {
            sourceGroups[groupKey] = [];
          }
          sourceGroups[groupKey].push(source);
        });

        // CSV real data source group
        if (sourceGroups.csv && sourceGroups.csv.length > 0) {
          allDataSources.push({
            id: 'csv_data',
            name: 'Real Data (CSV)',
            type: 'mysql',
            host: 'localhost:8001',
            status: 'connected',
            tables: sourceGroups.csv.map(s => ({
              name: s.name,
              tableName: s.table, // Store actual table name
              rowCount: s.rows,
              columns: s.columns.map((col: string) => ({
                name: col,
                type: 'VARCHAR',
                nullable: true,
                isPrimaryKey: false
              }))
            }))
          });
        }

        // Mock ERP data source group
        if (sourceGroups.mock && sourceGroups.mock.length > 0) {
          allDataSources.push({
            id: 'erp_data',
            name: 'ERP Mock Data',
            type: 'mysql',
            host: 'localhost:8001',
            status: 'connected',
            tables: sourceGroups.mock.map(s => ({
              name: s.name,
              tableName: s.table, // Store actual table name
              rowCount: s.rows,
              columns: s.columns.map((col: string) => ({
                name: col,
                type: 'VARCHAR',
                nullable: true,
                isPrimaryKey: false
              }))
            }))
          });
        }

        // Derived summary data source group
        if (sourceGroups.derived && sourceGroups.derived.length > 0) {
          allDataSources.push({
            id: 'derived_data',
            name: 'Summary Data',
            type: 'mysql',
            host: 'localhost:8001',
            status: 'connected',
            tables: sourceGroups.derived.map(s => ({
              name: s.name,
              tableName: s.table, // Store actual table name
              rowCount: s.rows,
              columns: s.columns.map((col: string) => ({
                name: col,
                type: 'VARCHAR',
                nullable: true,
                isPrimaryKey: false
              }))
            }))
          });
        }

        // Return backend data directly, don't add frontend mock data
        return allDataSources;
      }
    } catch (error) {
      console.error('Failed to load data sources from backend, using mock data:', error);
    }

    // If backend fails, return mock data
    return mockDataSources;
  },

  // Connect data source
  async connectDataSource(id: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const ds = mockDataSources.find(d => d.id === id);
    if (ds) {
      ds.status = 'connected';
      return true;
    }
    return false;
  },

  // Disconnect data source
  async disconnectDataSource(id: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const ds = mockDataSources.find(d => d.id === id);
    if (ds) {
      ds.status = 'disconnected';
      return true;
    }
    return false;
  },

  // Execute query
  async executeQuery(query: string): Promise<QueryResult> {
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Return different mock results based on query content
    if (query.includes('Top10') || query.includes('top10')) {
      return mockQueryResults.top10;
    } else if (query.includes('month') || query.includes('monthly')) {
      return mockQueryResults.monthly;
    } else {
      // Return default result
      return {
        columns: [
          { name: 'Field1', type: 'VARCHAR' },
          { name: 'Field2', type: 'INT' },
          { name: 'Field3', type: 'DECIMAL' }
        ],
        rows: [
          { 'Field1': 'Sample Data 1', 'Field2': 100, 'Field3': 1234.56 },
          { 'Field1': 'Sample Data 2', 'Field2': 200, 'Field3': 2345.67 },
          { 'Field1': 'Sample Data 3', 'Field2': 300, 'Field3': 3456.78 }
        ],
        executionTime: 100,
        totalRows: 3
      };
    }
  },

  // Generate SQL
  async generateSQL(question: string): Promise<{ sql: string; reasoning: string[] }> {
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simple rule-based SQL generation
    if (question.includes('sales') && question.includes('Top10')) {
      return {
        sql: `SELECT
  p.name AS product_name,
  SUM(o.quantity) AS sales_volume,
  SUM(o.total_amount) AS sales_amount
FROM ERP.Orders o
JOIN ERP.Products p ON o.product_id = p.product_id
WHERE o.order_date >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)
GROUP BY p.product_id, p.name
ORDER BY sales_volume DESC
LIMIT 10;`,
        reasoning: [
          '1. Identify time range: "past 30 days" → WHERE order_date >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)',
          '2. Determine main metric: "sales" → SUM(quantity)',
          '3. Join tables: Orders table needs JOIN with Products table to get product name',
          '4. Grouping: group by product → GROUP BY product_id, name',
          '5. Sort and limit: Top10 → ORDER BY sales_volume DESC LIMIT 10'
        ]
      };
    } else if (question.includes('monthly')) {
      return {
        sql: `SELECT
  DATE_FORMAT(order_date, '%Y-%m') AS month,
  COUNT(*) AS orders,
  SUM(total_amount) AS revenue,
  AVG(total_amount) AS avg_order_value
FROM ERP.Orders
WHERE order_date >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH)
GROUP BY DATE_FORMAT(order_date, '%Y-%m')
ORDER BY month;`,
        reasoning: [
          '1. Identify time range: "monthly" → group by month',
          '2. Format date: DATE_FORMAT(order_date, "%Y-%m") AS month',
          '3. Calculate metrics: orders (COUNT), revenue (SUM), avg order value (AVG)',
          '4. Grouping: GROUP BY month',
          '5. Time filter: WHERE order_date >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH)'
        ]
      };
    } else {
      // Default SQL
      return {
        sql: `SELECT * FROM ERP.Products LIMIT 100;`,
        reasoning: [
          '1. Query products table',
          '2. Limit to 100 records'
        ]
      };
    }
  }
};