# Mnemogram SDK for TypeScript

A TypeScript/Node.js SDK for the Mnemogram API - your intelligent memory system for AI agents and applications.

## Installation

```bash
npm install @mnemogram/sdk
```

## Quick Start

```typescript
import { MnemogramClient } from '@mnemogram/sdk';

const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY);
await client.ingest("My Document", "Important project notes", "./document.pdf");
const results = await client.recall("project requirements");
```

## Table of Contents

- [Authentication](#authentication)
- [Configuration](#configuration)
- [API Reference](#api-reference)
  - [Memory Management](#memory-management)
  - [Search & Recall](#search--recall)
  - [API Key Management](#api-key-management)
  - [Usage Statistics](#usage-statistics)
- [Caching](#caching)
- [Error Handling](#error-handling)
- [TypeScript Types](#typescript-types)
- [Examples](#examples)

## Authentication

Get your API key from the [Mnemogram dashboard](https://mnemogram.com/dashboard) and set it as an environment variable:

```bash
export MNEMOGRAM_API_KEY="your_api_key_here"
```

## Configuration

### Basic Configuration

```typescript
import { MnemogramClient } from '@mnemogram/sdk';

const client = new MnemogramClient('your_api_key');
```

### Advanced Configuration

```typescript
import { MnemogramClient } from '@mnemogram/sdk';

const client = new MnemogramClient('your_api_key', {
  baseUrl: 'https://api.mnemogram.com',  // Custom API endpoint
  timeout: 30000,                         // Request timeout in ms
  cache: true,                           // Enable caching
  cacheTTL: 300,                         // Cache TTL in seconds
  cacheMaxEntries: 100                   // Maximum cache entries
});
```

## API Reference

### Memory Management

#### `ingest(name: string, description: string, file: File | Buffer | string): Promise<IngestResponse>`

Upload a memory to Mnemogram.

```typescript
// Upload from file path
const response = await client.ingest(
  "Project Documentation", 
  "Complete project specifications", 
  "./project_docs.pdf"
);

// Upload from Buffer
const fileBuffer = fs.readFileSync('./document.txt');
const response = await client.ingest(
  "Text Document",
  "Important notes",
  fileBuffer
);

// Browser: Upload from File object
const response = await client.ingest(
  "User Upload",
  "Document from user",
  fileInput.files[0]
);
```

#### `listMemories(): Promise<Memory[]>`

List all memories in your account.

```typescript
const memories = await client.listMemories();
console.log(`You have ${memories.length} memories`);

memories.forEach(memory => {
  console.log(`${memory.name}: ${memory.description}`);
  console.log(`Status: ${memory.status}, Size: ${memory.size_bytes} bytes`);
});
```

#### `deleteMemory(memoryId: string): Promise<void>`

Delete a specific memory.

```typescript
await client.deleteMemory('memory_12345');
console.log('Memory deleted successfully');
```

### Search & Recall

#### `search(memoryId: string, query: string, limit?: number): Promise<SearchResponse>`

Search within a specific memory.

```typescript
const results = await client.search(
  'memory_12345', 
  'API authentication methods',
  10
);

results.results.forEach(result => {
  console.log(`Score: ${result.score}`);
  console.log(`Content: ${result.content}`);
  console.log(`Metadata:`, result.metadata);
});
```

#### `recall(query: string, limit?: number, memories?: string[]): Promise<RecallResponse>`

Search across all memories or specific ones.

```typescript
// Search across all memories
const results = await client.recall('machine learning algorithms');

// Search specific memories only
const results = await client.recall(
  'neural networks', 
  5, 
  ['memory_12345', 'memory_67890']
);

results.results.forEach(result => {
  console.log(`Memory: ${result.memory_name}`);
  console.log(`Content: ${result.content}`);
  console.log(`Relevance: ${result.score}`);
});
```

### API Key Management

#### `listApiKeys(): Promise<ApiKey[]>`

List all API keys in your account.

```typescript
const apiKeys = await client.listApiKeys();

apiKeys.forEach(key => {
  console.log(`${key.name}: ${key.key_prefix}***`);
  console.log(`Created: ${key.created_at}`);
  console.log(`Last used: ${key.last_used || 'Never'}`);
  console.log(`Permissions: ${key.permissions.join(', ')}`);
});
```

#### `createApiKey(name: string, permissions?: string[]): Promise<CreateApiKeyResponse>`

Create a new API key.

```typescript
const newKey = await client.createApiKey(
  'Production Key',
  ['read', 'write', 'delete']
);

console.log(`New API key: ${newKey.key}`);
// Store this securely - it won't be shown again!
```

#### `revokeApiKey(keyId: string): Promise<void>`

Revoke an existing API key.

```typescript
await client.revokeApiKey('key_12345');
console.log('API key revoked');
```

### Usage Statistics

#### `getUsage(): Promise<Usage>`

Get your account usage statistics.

```typescript
const usage = await client.getUsage();

console.log(`Memories: ${usage.memories_count}/${usage.limits.max_memories}`);
console.log(`Storage: ${usage.total_size_bytes} bytes`);
console.log(`API calls today: ${usage.api_calls_today}/${usage.limits.max_api_calls_day}`);
console.log(`Plan: ${usage.plan}`);
```

## Caching

Enable client-side caching to improve performance and reduce API calls:

```typescript
// Enable caching with default settings (5min TTL, 100 entries)
const client = new MnemogramClient('your_api_key', { cache: true });

// Custom cache settings
const client = new MnemogramClient('your_api_key', {
  cache: true,
  cacheTTL: 600,        // 10 minutes
  cacheMaxEntries: 200  // 200 entries max
});
```

### Cache Management

```typescript
// Clear cache manually
client.clearCache();

// Get cache statistics
const stats = client.getCacheStats();
console.log(`Cache entries: ${stats.size}`);
console.log(`Cache enabled: ${stats.enabled}`);
```

### What Gets Cached?

- Search and recall operations are automatically cached
- Memory listings and usage statistics are cached
- Ingest, delete, and API key operations are never cached
- Cache keys include the request method, endpoint, and parameters

## Error Handling

The SDK throws descriptive errors for different scenarios:

```typescript
import { MnemogramClient } from '@mnemogram/sdk';

try {
  const client = new MnemogramClient('invalid_key');
  const results = await client.recall('test query');
} catch (error) {
  if (error.message.includes('401') || error.message.includes('Authentication')) {
    console.error('Invalid API key');
  } else if (error.message.includes('429') || error.message.includes('rate limit')) {
    console.error('Rate limit exceeded, please try again later');
  } else if (error.message.includes('Network error')) {
    console.error('Connection failed:', error.message);
  } else {
    console.error('API error:', error.message);
  }
}
```

### Common Error Patterns

```typescript
async function robustRecall(query: string, retries: number = 3): Promise<RecallResponse> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await client.recall(query);
    } catch (error) {
      if (error.message.includes('429') && attempt < retries) {
        // Rate limited - wait and retry
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        continue;
      }
      throw error; // Re-throw if not rate limit or final attempt
    }
  }
}
```

## TypeScript Types

The SDK exports all TypeScript types for full type safety:

```typescript
import { 
  MnemogramClient,
  Memory,
  SearchResult,
  RecallResult,
  Usage,
  ApiKey,
  MnemogramOptions,
  IngestRequest,
  SearchRequest,
  RecallRequest,
  MnemogramError
} from '@mnemogram/sdk';

// Use types for better development experience
function processMemories(memories: Memory[]): void {
  memories.forEach(memory => {
    // TypeScript knows all Memory properties
    console.log(memory.name, memory.status, memory.created_at);
  });
}

// Type-safe configuration
const options: MnemogramOptions = {
  cache: true,
  cacheTTL: 300,
  timeout: 15000
};
```

### Core Types

```typescript
interface Memory {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  size_bytes?: number;
  status?: 'processing' | 'ready' | 'error';
}

interface SearchResult {
  id: string;
  content: string;
  score: number;
  metadata?: Record<string, any>;
}

interface RecallResult {
  memory_id: string;
  memory_name: string;
  content: string;
  score: number;
  metadata?: Record<string, any>;
}

interface Usage {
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
```

## Examples

See the [examples/](./examples/) directory for complete working examples:

- **[basic.ts](./examples/basic.ts)** - Simple ingest and search
- **[multi-agent.ts](./examples/multi-agent.ts)** - Multiple agents sharing memories  
- **[caching.ts](./examples/caching.ts)** - Caching configuration and usage
- **[batch-recall.ts](./examples/batch-recall.ts)** - Efficient batch queries
- **[openclaw-integration.ts](./examples/openclaw-integration.ts)** - Using with OpenClaw agents

## Contributor Validation

Before opening a PR, run the repository's canonical validation command:

```bash
npm run build
```

The package currently treats build output as the required local quality gate.

## Release Workflow

`@mnemogram/sdk` uses a conservative release path:

- merge reviewed changes to `main`
- prepare a dedicated version-bump / release PR
- run the manual **Release Gate** GitHub Actions workflow
- inspect the generated `npm pack` artifact
- publish manually from a trusted maintainer environment

This repo intentionally does **not** auto-publish from GitHub Actions. See [RELEASING.md](./RELEASING.md) for the authoritative release procedure.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Support

- Documentation: [https://docs.mnemogram.com](https://docs.mnemogram.com)
- Issues: [GitHub Issues](https://github.com/stbain/mnemogram-sdk-ts/issues)
- Email: support@mnemogram.com