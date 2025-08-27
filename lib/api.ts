/**
 * API client for ValuWiki RAG backend
 * Handles all communication with the FastAPI backend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Types matching the backend API
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface Citation {
  citation_number: number;
  text_snippet: string;
  score?: number;
  source_metadata: {
    filename?: string;
    page_number?: number;
    page_label?: string;
    chunk_id?: string;
    file_hash?: string;
    title?: string;
    author?: string;
  };
}

export interface ChatCompletionRequest {
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  include_citations?: boolean;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  citations?: Citation[];
  processing_time?: number;
}

export interface IngestResponse {
  success: boolean;
  filename: string;
  chunks_created?: number;
  pages_processed?: number;
  processing_time?: number;
  file_hash?: string;
  error?: string;
}

export interface HealthResponse {
  status: string;
  rag_service: string;
  vector_store: {
    status?: string;
    vector_count?: number;
    [key: string]: unknown;
  };
  timestamp: string;
  reranking_enabled?: boolean;
  rerank_model?: string;
}

export interface DocumentInfo {
  file_hash: string;
  filename: string;
  total_pages?: number;
  author?: string;
  title?: string;
  processing_timestamp?: string;
}

export interface ListDocumentsResponse {
  success: boolean;
  documents: DocumentInfo[];
  total_count: number;
  error?: string;
}

export interface DeleteDocumentResponse {
  success: boolean;
  deleted_nodes: number;
  file_hash: string;
  error?: string;
}

// API Client Class
export class RAGApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        errorData.detail || 
        `HTTP ${response.status}: ${response.statusText}`
      );
    }

    return response.json();
  }

  async healthCheck(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/v1/health');
  }

  async chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    return this.request<ChatCompletionResponse>('/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async ingestDocument(file: File): Promise<IngestResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/v1/ingest`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        errorData.detail || 
        `HTTP ${response.status}: ${response.statusText}`
      );
    }

    return response.json();
  }

  async validateDocument(file: File): Promise<{ valid: boolean; error?: string; page_count?: number; file_size?: number }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/v1/validate`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        errorData.detail || 
        `HTTP ${response.status}: ${response.statusText}`
      );
    }

    return response.json();
  }

  async getStats(): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>('/v1/stats');
  }

  async listModels(): Promise<{ data: Array<{ id: string; object: string; created: number; owned_by: string }> }> {
    return this.request('/v1/models');
  }

  async listDocuments(): Promise<ListDocumentsResponse> {
    return this.request<ListDocumentsResponse>('/v1/documents');
  }

  async deleteDocument(fileHash: string): Promise<DeleteDocumentResponse> {
    const response = await fetch(`${this.baseUrl}/v1/documents/${encodeURIComponent(fileHash)}`, {
      method: 'DELETE',
      headers: this.headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new APIError(
        errorData.detail || `HTTP ${response.status}: ${response.statusText}`,
        response.status,
        errorData
      );
    }

    return response.json();
  }
}

// Default client instance
export const apiClient = new RAGApiClient();

// Utility functions for common operations
export const chatWithRAG = async (
  messages: ChatMessage[],
  options: Partial<ChatCompletionRequest> = {}
): Promise<ChatCompletionResponse> => {
  return apiClient.chatCompletion({
    messages,
    include_citations: true,
    temperature: 0.1,
    max_tokens: 1000,
    ...options,
  });
};

export const uploadDocument = async (file: File): Promise<IngestResponse> => {
  return apiClient.ingestDocument(file);
};

export const checkHealth = async (): Promise<HealthResponse> => {
  return apiClient.healthCheck();
};

export const listDocuments = async (): Promise<ListDocumentsResponse> => {
  return apiClient.listDocuments();
};

export const deleteDocument = async (fileHash: string): Promise<DeleteDocumentResponse> => {
  return apiClient.deleteDocument(fileHash);
};

// Error handling helpers
export class APIError extends Error {
  constructor(
    message: string,
    public status?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export const handleAPIError = (error: unknown): string => {
  if (error instanceof APIError) {
    return error.message;
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unexpected error occurred';
};