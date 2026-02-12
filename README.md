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
  baseUrl: 'https://api.mnemogram.com' // optional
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