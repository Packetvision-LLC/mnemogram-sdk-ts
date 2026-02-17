export interface MnemogramOptions {
  baseUrl?: string;
  timeout?: number;
  cache?: boolean;
  cacheTTL?: number; // in seconds, default 300 (5 minutes)
  cacheMaxEntries?: number; // default 100
}

export interface Memory {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  size_bytes?: number;
  status?: 'processing' | 'ready' | 'error';
}

// Type for file uploads that works in both Node.js and browser environments
export type FileInput = Buffer | string | { name: string; stream?: () => ReadableStream };

export interface IngestRequest {
  name: string;
  description: string;
  file: FileInput;
}

export interface IngestResponse {
  memory_id: string;
  status: string;
  message: string;
}

export interface SearchRequest {
  memory_id: string;
  query: string;
  limit?: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
}

export interface SearchResult {
  id: string;
  content: string;
  score: number;
  metadata?: Record<string, any>;
}

export interface RecallRequest {
  query: string;
  limit?: number;
  memories?: string[];
}

export interface RecallResponse {
  results: RecallResult[];
  total: number;
}

export interface RecallResult {
  memory_id: string;
  memory_name: string;
  content: string;
  score: number;
  metadata?: Record<string, any>;
}

export interface Usage {
  memories_count: number;
  total_size_bytes: number;
  api_calls_today: number;
  api_calls_month: number;
  plan: string;
  limits: {
    max_memories: number;
    max_size_bytes: number;
    max_api_calls_day: number;
    max_api_calls_month: number;
  };
}

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used?: string;
  permissions: string[];
}

export interface CreateApiKeyRequest {
  name: string;
  permissions?: string[];
}

export interface CreateApiKeyResponse {
  id: string;
  name: string;
  key: string;
  permissions: string[];
}

export interface MnemogramError {
  error: string;
  message: string;
  code?: string;
}