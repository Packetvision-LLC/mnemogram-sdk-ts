import fetch from 'node-fetch';
import FormData from 'form-data';
import {
  MnemogramOptions,
  Memory,
  IngestRequest,
  IngestResponse,
  SearchRequest,
  SearchResponse,
  RecallRequest,
  RecallResponse,
  Usage,
  ApiKey,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  MnemogramError
} from './types.js';

export class MnemogramClient {
  private apiKey: string;
  private baseUrl: string;
  private timeout: number;

  constructor(apiKey: string, options: MnemogramOptions = {}) {
    this.apiKey = apiKey;
    this.baseUrl = options.baseUrl || 'https://api.mnemogram.com';
    this.timeout = options.timeout || 30000;
  }

  private async makeRequest(
    endpoint: string,
    method: 'GET' | 'POST' | 'DELETE' = 'GET',
    body?: any,
    isFormData: boolean = false
  ): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.apiKey}`,
      'User-Agent': '@mnemogram/sdk/0.1.0'
    };

    if (!isFormData && body) {
      headers['Content-Type'] = 'application/json';
    }

    const config: any = {
      method,
      headers,
      timeout: this.timeout
    };

    if (body) {
      config.body = isFormData ? body : JSON.stringify(body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        const error: MnemogramError = data as MnemogramError;
        throw new Error(`Mnemogram API Error: ${error.message || error.error}`);
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(`Network error: ${error}`);
    }
  }

  /**
   * Upload a memory to Mnemogram
   */
  async ingest(name: string, description: string, file: File | Buffer | string): Promise<IngestResponse> {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);

    if (typeof file === 'string') {
      // If it's a file path, read it
      const fs = await import('fs');
      const fileBuffer = fs.readFileSync(file);
      formData.append('file', fileBuffer, { filename: file.split('/').pop() });
    } else if (file instanceof Buffer) {
      formData.append('file', file, { filename: 'upload' });
    } else {
      // Assume it's a File object (browser environment)
      formData.append('file', file as any);
    }

    return this.makeRequest('/v1/memories', 'POST', formData, true);
  }

  /**
   * Search within a specific memory
   */
  async search(memoryId: string, query: string, limit?: number): Promise<SearchResponse> {
    const body: SearchRequest = { memory_id: memoryId, query };
    if (limit) body.limit = limit;
    
    return this.makeRequest('/v1/search', 'POST', body);
  }

  /**
   * Search across all memories
   */
  async recall(query: string, limit?: number, memories?: string[]): Promise<RecallResponse> {
    const body: RecallRequest = { query };
    if (limit) body.limit = limit;
    if (memories) body.memories = memories;
    
    return this.makeRequest('/v1/recall', 'POST', body);
  }

  /**
   * List all memories
   */
  async listMemories(): Promise<Memory[]> {
    const response = await this.makeRequest('/v1/memories');
    return response.memories || [];
  }

  /**
   * Delete a memory
   */
  async deleteMemory(memoryId: string): Promise<void> {
    await this.makeRequest(`/v1/memories/${memoryId}`, 'DELETE');
  }

  /**
   * Get usage statistics
   */
  async getUsage(): Promise<Usage> {
    return this.makeRequest('/v1/usage');
  }

  /**
   * List API keys
   */
  async listApiKeys(): Promise<ApiKey[]> {
    const response = await this.makeRequest('/v1/api-keys');
    return response.api_keys || [];
  }

  /**
   * Create a new API key
   */
  async createApiKey(name: string, permissions?: string[]): Promise<CreateApiKeyResponse> {
    const body: CreateApiKeyRequest = { name };
    if (permissions) body.permissions = permissions;
    
    return this.makeRequest('/v1/api-keys', 'POST', body);
  }

  /**
   * Revoke an API key
   */
  async revokeApiKey(keyId: string): Promise<void> {
    await this.makeRequest(`/v1/api-keys/${keyId}`, 'DELETE');
  }
}