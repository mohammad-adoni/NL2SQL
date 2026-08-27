// Real API Service
import axios from 'axios';

// Configure axios base URL - using proxy path
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000, // 5 minutes timeout for LLM SQL Agent operations
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // You can add auth tokens here
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Type definitions
export interface FileUploadResponse {
  success: boolean;
  file_id?: string;
  message: string;
  headers?: string[];
  column_info?: Array<{
    name: string;
    type: string;
    nullable: boolean;
    unique_values: number;
    sample_values: any[];
  }>;
  total_columns?: number;
  estimated_rows?: number;
}

export interface QueryRequest {
  query: string;
  file_id?: string;
  table_name?: string;
  columns?: string[];
  limit?: number;
}

export interface QueryResponse {
  success: boolean;
  data?: any[];
  answer?: string;
  sql?: string;
  total_rows?: number;
  returned_rows?: number;
  columns?: string[];
  error?: string;
  visualization?: string;
}

export interface VisualizationRequest {
  file_id?: string;
  chart_type: 'bar' | 'line' | 'pie' | 'scatter' | 'histogram' | 'box' | 'heatmap';
  x_column?: string;
  y_column?: string;
  group_by?: string;
  title?: string;
  limit?: number;
}

export interface VisualizationResponse {
  success: boolean;
  chart_url?: string;
  chart_html?: string;
  error?: string;
}

export interface ChatRequest {
  message: string;
  session_id?: string;
  file_id?: string;
  table_name?: string;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  session_id: string;
  data?: any[];
  visualization?: string;
  error?: string;
}

export interface FileInfo {
  file_id: string;
  filename: string;
  file_type: string;
  total_columns: number;
  estimated_rows: number;
}

// API service
export const api = {
  // Get data sources list
  async getDataSources(): Promise<{ success: boolean; sources: any[] }> {
    const response = await apiClient.get('/datasources');
    return response;
  },

  // Upload file
  async uploadFile(file: File): Promise<FileUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  // Query data
  async queryData(request: QueryRequest): Promise<QueryResponse> {
    console.log('API.queryData - request params:', request);
    console.log('API.queryData - baseURL:', API_BASE_URL);
    console.log('API.queryData - full URL:', `${API_BASE_URL}/query`);
    const response = await apiClient.post('/query', request);
    console.log('API.queryData - response:', response);
    return response;
  },

  // Create visualization
  async createVisualization(request: VisualizationRequest): Promise<VisualizationResponse> {
    const response = await apiClient.post('/visualize', request);
    return response;
  },

  // Chat conversation
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const response = await apiClient.post('/chat', request);
    return response;
  },

  // Get file list
  async getFiles(): Promise<{ files: FileInfo[] }> {
    const response = await apiClient.get('/files');
    return response;
  },

  // Delete file
  async deleteFile(fileId: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete(`/files/${fileId}`);
    return response;
  },

  // Health check
  async healthCheck(): Promise<{
    status: string;
    files_loaded: number;
    active_agents: number;
    active_sessions: number;
  }> {
    const response = await apiClient.get('/health');
    return response;
  }
};

// Export file upload helper
export const uploadFileHelper = async (file: File) => {
  try {
    const result = await api.uploadFile(file);
    if (result.success) {
      return {
        success: true,
        fileId: result.file_id!,
        filename: file.name,
        headers: result.headers!,
        columnInfo: result.column_info!,
        totalColumns: result.total_columns!,
        estimatedRows: result.estimated_rows!
      };
    } else {
      throw new Error(result.message || 'Upload failed');
    }
  } catch (error: any) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error.response?.data?.detail || error.message || 'File upload failed'
    };
  }
};

// Export query helper
export const queryDataHelper = async (query: string, fileId?: string) => {
  try {
    if (!fileId) {
      throw new Error('Please upload a file first');
    }

    const result = await api.queryData({
      query,
      file_id: fileId,
      limit: 100
    });

    if (result.success) {
      return {
        success: true,
        data: result.data || [],
        answer: result.answer || '',
        columns: result.columns || [],
        totalRows: result.total_rows || 0,
        returnedRows: result.returned_rows || 0
      };
    } else {
      throw new Error(result.error || 'Query failed');
    }
  } catch (error: any) {
    console.error('Query error:', error);
    return {
      success: false,
      error: error.response?.data?.detail || error.message || 'Query data failed'
    };
  }
};

// Export visualization helper
export const createVisualizationHelper = async (
  chartType: string,
  fileId?: string,
  xColumn?: string,
  yColumn?: string,
  title?: string
) => {
  try {
    if (!fileId) {
      throw new Error('Please upload a file first');
    }

    const result = await api.createVisualization({
      file_id: fileId,
      chart_type: chartType as any,
      x_column: xColumn,
      y_column: yColumn,
      title: title,
      limit: 100
    });

    if (result.success) {
      return {
        success: true,
        chartHtml: result.chart_html!
      };
    } else {
      throw new Error(result.error || 'Create visualization failed');
    }
  } catch (error: any) {
    console.error('Visualization error:', error);
    return {
      success: false,
      error: error.response?.data?.detail || error.message || 'Create visualization failed'
    };
  }
};

// Export chat helper
export const chatHelper = async (
  message: string,
  fileId?: string,
  sessionId?: string,
  tableName?: string
) => {
  try {
    // If no fileId but tableName exists, query using tableName
    if (!fileId && !tableName) {
      throw new Error('Please upload a file or select a data source first');
    }

    const result = await api.chat({
      message,
      file_id: fileId,
      table_name: tableName,
      session_id: sessionId
    });

    if (result.success) {
      return {
        success: true,
        message: result.message,
        sessionId: result.session_id,
        data: result.data || []
      };
    } else {
      throw new Error(result.error || 'Conversation failed');
    }
  } catch (error: any) {
    console.error('Chat error:', error);
    return {
      success: false,
      error: error.response?.data?.detail || error.message || 'Send message failed'
    };
  }
};