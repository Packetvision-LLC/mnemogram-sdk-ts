# Mnemogram TypeScript SDK

A TypeScript SDK for the Mnemogram API - your personal AI memory service.

## Installation

```bash
npm install @mnemogram/sdk
```

## Quick Start

```typescript
import { MnemogramClient } from '@mnemogram/sdk';

// Initialize the client
const client = new MnemogramClient('your-api-key', {
  baseUrl: 'https://api.mnemogram.com', // optional
  cache: true, // Enable caching (default: false)
  cacheTTL: 300, // Cache TTL in seconds (default: 300 = 5 minutes)
  cacheMaxEntries: 100 // Max cache entries (default: 100)
});

// Upload a memory
const memory = await client.ingest(
  'Meeting Notes',
  'Notes from the product planning meeting',
  '/path/to/notes.txt'
);

// Search across all memories
const results = await client.recall('product roadmap');

// Search within a specific memory
const searchResults = await client.search(memory.memory_id, 'action items');

// List all memories
const memories = await client.listMemories();

// Get usage statistics
const usage = await client.getUsage();
```

## API Reference

### Constructor

```typescript
new MnemogramClient(apiKey: string, options?: MnemogramOptions)
```

**Parameters:**
- `apiKey` - Your Mnemogram API key
- `options.baseUrl` - Base URL for the API (default: 'https://api.mnemogram.com')
- `options.timeout` - Request timeout in milliseconds (default: 30000)
- `options.cache` - Enable client-side caching (default: false)
- `options.cacheTTL` - Cache TTL in seconds (default: 300)
- `options.cacheMaxEntries` - Maximum cache entries (default: 100)

### Methods

#### `ingest(name, description, file)`

Upload a memory to Mnemogram.

```typescript
await client.ingest('Document Title', 'Document description', file);
```

**Parameters:**
- `name` - Display name for the memory
- `description` - Description of the memory content
- `file` - File path (string), Buffer, or File object

**Returns:** `IngestResponse` with memory ID and status

#### `search(memoryId, query, limit?)`

Search within a specific memory.

```typescript
const results = await client.search('memory-id', 'search query', 10);
```

**Parameters:**
- `memoryId` - ID of the memory to search
- `query` - Search query string
- `limit` - Maximum number of results (optional)

**Returns:** `SearchResponse` with matching results

#### `recall(query, limit?, memories?)`

Search across all memories or a subset.

```typescript
const results = await client.recall('search query', 10, ['memory1', 'memory2']);
```

**Parameters:**
- `query` - Search query string
- `limit` - Maximum number of results (optional)
- `memories` - Array of memory IDs to search (optional, searches all if not provided)

**Returns:** `RecallResponse` with matching results from all memories

#### `listMemories()`

Get a list of all your memories.

```typescript
const memories = await client.listMemories();
```

**Returns:** Array of `Memory` objects

#### `deleteMemory(memoryId)`

Delete a memory permanently.

```typescript
await client.deleteMemory('memory-id');
```

**Parameters:**
- `memoryId` - ID of the memory to delete

#### `getUsage()`

Get your current usage statistics and limits.

```typescript
const usage = await client.getUsage();
```

**Returns:** `Usage` object with counts, limits, and plan information

#### `listApiKeys()`

List all API keys for your account.

```typescript
const keys = await client.listApiKeys();
```

**Returns:** Array of `ApiKey` objects

#### `createApiKey(name, permissions?)`

Create a new API key.

```typescript
const newKey = await client.createApiKey('My App Key', ['read', 'write']);
```

**Parameters:**
- `name` - Name for the API key
- `permissions` - Array of permission strings (optional)

**Returns:** `CreateApiKeyResponse` with the new key

#### `revokeApiKey(keyId)`

Revoke an API key.

```typescript
await client.revokeApiKey('key-id');
```

**Parameters:**
- `keyId` - ID of the key to revoke

#### `clearCache()`

Clear the client-side cache (if caching is enabled).

```typescript
client.clearCache();
```

#### `getCacheStats()`

Get cache statistics.

```typescript
const stats = client.getCacheStats();
console.log(`Cache size: ${stats.size}, Enabled: ${stats.enabled}`);
```

**Returns:** Object with `size` (number of cached entries) and `enabled` (boolean)

## Caching

The SDK supports client-side caching for search and recall operations to improve performance and reduce API calls.

```typescript
const client = new MnemogramClient('your-api-key', {
  cache: true, // Enable caching
  cacheTTL: 300, // 5 minutes TTL
  cacheMaxEntries: 100 // Max 100 cached responses
});

// First call hits the API
const results1 = await client.recall('machine learning');

// Second identical call returns cached result
const results2 = await client.recall('machine learning'); // From cache

// Clear cache when needed
client.clearCache();
```

**Caching behavior:**
- Only `search()` and `recall()` operations are cached
- Cache keys are based on query parameters (query + memoryId)
- Cache automatically evicts expired entries
- LRU eviction when max entries exceeded
- Mutation operations (ingest, delete, etc.) are never cached

## Error Handling

The SDK throws standard JavaScript errors. API errors include the error message from the server:

```typescript
try {
  const results = await client.search('invalid-id', 'query');
} catch (error) {
  console.error('API Error:', error.message);
}
```

## TypeScript Support

The SDK is written in TypeScript and includes full type definitions. All request and response types are exported:

```typescript
import { 
  MnemogramClient, 
  Memory, 
  SearchResponse, 
  Usage 
} from '@mnemogram/sdk';
```

## Browser Support

The SDK supports both Node.js and browser environments. In the browser, pass File objects directly to `ingest()`:

```typescript
// In the browser with a file input
const fileInput = document.querySelector('input[type="file"]');
const file = fileInput.files[0];
await client.ingest('Upload', 'User upload', file);
```

## License

MIT