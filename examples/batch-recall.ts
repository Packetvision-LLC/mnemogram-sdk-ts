/**
 * Batch Recall Operations
 * 
 * This example demonstrates efficient batch processing of multiple queries
 * using Promise concurrency control and optimization strategies.
 */

import { MnemogramClient, RecallResponse } from '@mnemogram/sdk';

interface BatchQuery {
  id: string;
  query: string;
  limit?: number;
  memories?: string[];
  priority?: 'high' | 'medium' | 'low';
}

interface BatchResult {
  id: string;
  query: string;
  results: RecallResponse;
  duration: number;
  cached?: boolean;
  error?: string;
}

class BatchQueryProcessor {
  private client: MnemogramClient;
  private concurrentLimit: number;
  
  constructor(apiKey: string, concurrentLimit: number = 5) {
    this.client = new MnemogramClient(apiKey, {
      cache: true,
      cacheTTL: 300,
      cacheMaxEntries: 200
    });
    this.concurrentLimit = concurrentLimit;
  }
  
  async processBatch(queries: BatchQuery[]): Promise<BatchResult[]> {
    console.log(`🚀 Processing ${queries.length} queries with max ${this.concurrentLimit} concurrent requests`);
    
    const results: BatchResult[] = [];
    
    // Process queries in batches to respect rate limits
    for (let i = 0; i < queries.length; i += this.concurrentLimit) {
      const batch = queries.slice(i, i + this.concurrentLimit);
      console.log(`   📦 Processing batch ${Math.floor(i/this.concurrentLimit) + 1}/${Math.ceil(queries.length/this.concurrentLimit)} (${batch.length} queries)`);
      
      const batchPromises = batch.map(query => this.processQuery(query));
      const batchResults = await Promise.allSettled(batchPromises);
      
      // Process results
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({
            id: batch[index].id,
            query: batch[index].query,
            results: { results: [], total: 0 },
            duration: 0,
            error: result.reason?.message || 'Unknown error'
          });
        }
      });
      
      // Rate limiting - small delay between batches
      if (i + this.concurrentLimit < queries.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return results;
  }
  
  private async processQuery(query: BatchQuery): Promise<BatchResult> {
    const startTime = Date.now();
    
    try {
      const results = await this.client.recall(
        query.query,
        query.limit || 5,
        query.memories
      );
      
      const duration = Date.now() - startTime;
      
      return {
        id: query.id,
        query: query.query,
        results,
        duration,
        cached: duration < 50 // Heuristic for cached responses
      };
    } catch (error) {
      return {
        id: query.id,
        query: query.query,
        results: { results: [], total: 0 },
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  getCacheStats() {
    return this.client.getCacheStats();
  }
  
  clearCache() {
    this.client.clearCache();
  }
}

async function demonstrateBasicBatchProcessing() {
  console.log('\n📊 Basic Batch Processing');
  console.log('=========================');
  
  const processor = new BatchQueryProcessor(process.env.MNEMOGRAM_API_KEY!, 3);
  
  // Define a batch of related queries
  const queries: BatchQuery[] = [
    { id: 'q1', query: 'machine learning algorithms', limit: 3 },
    { id: 'q2', query: 'neural network architectures', limit: 3 },
    { id: 'q3', query: 'data preprocessing techniques', limit: 3 },
    { id: 'q4', query: 'model evaluation metrics', limit: 3 },
    { id: 'q5', query: 'feature engineering methods', limit: 3 },
    { id: 'q6', query: 'hyperparameter optimization', limit: 3 },
  ];
  
  const startTime = Date.now();
  const results = await processor.processBatch(queries);
  const totalTime = Date.now() - startTime;
  
  console.log(`\n📊 Batch Results (completed in ${totalTime}ms):`);
  console.log('================================================');
  
  let totalResults = 0;
  let cachedQueries = 0;
  let errorCount = 0;
  
  results.forEach(result => {
    if (result.error) {
      console.log(`❌ ${result.id}: "${result.query}" - Error: ${result.error}`);
      errorCount++;
    } else {
      const cacheIndicator = result.cached ? '📋' : '🌐';
      console.log(`${cacheIndicator} ${result.id}: "${result.query}" (${result.duration}ms)`);
      console.log(`   └─ ${result.results.total} results found`);
      
      totalResults += result.results.total;
      if (result.cached) cachedQueries++;
      
      // Show top result
      if (result.results.results.length > 0) {
        const topResult = result.results.results[0];
        console.log(`      "${topResult.content.substring(0, 80)}..." (score: ${topResult.score.toFixed(3)})`);
      }
    }
    console.log('');
  });
  
  console.log(`📈 Summary:`);
  console.log(`   Total results: ${totalResults}`);
  console.log(`   Cached queries: ${cachedQueries}/${results.length - errorCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Average time per query: ${(totalTime / queries.length).toFixed(0)}ms`);
}

async function demonstratePriorityBatching() {
  console.log('\n🎯 Priority-Based Batching');
  console.log('==========================');
  
  const processor = new BatchQueryProcessor(process.env.MNEMOGRAM_API_KEY!, 4);
  
  // Mix of high, medium, and low priority queries
  const queries: BatchQuery[] = [
    { id: 'urgent1', query: 'critical system error debugging', priority: 'high', limit: 5 },
    { id: 'urgent2', query: 'production database optimization', priority: 'high', limit: 5 },
    { id: 'normal1', query: 'user interface improvements', priority: 'medium', limit: 3 },
    { id: 'normal2', query: 'code review best practices', priority: 'medium', limit: 3 },
    { id: 'normal3', query: 'documentation standards', priority: 'medium', limit: 3 },
    { id: 'background1', query: 'historical project analysis', priority: 'low', limit: 2 },
    { id: 'background2', query: 'market research trends', priority: 'low', limit: 2 },
  ];
  
  // Sort by priority
  const priorityOrder = { 'high': 1, 'medium': 2, 'low': 3 };
  const sortedQueries = queries.sort((a, b) => {
    const aPriority = priorityOrder[a.priority || 'medium'];
    const bPriority = priorityOrder[b.priority || 'medium'];
    return aPriority - bPriority;
  });
  
  console.log('🔄 Processing queries by priority order...');
  const results = await processor.processBatch(sortedQueries);
  
  // Group results by priority
  const resultsByPriority = results.reduce((acc, result) => {
    const originalQuery = queries.find(q => q.id === result.id);
    const priority = originalQuery?.priority || 'medium';
    if (!acc[priority]) acc[priority] = [];
    acc[priority].push(result);
    return acc;
  }, {} as Record<string, BatchResult[]>);
  
  ['high', 'medium', 'low'].forEach(priority => {
    if (resultsByPriority[priority]) {
      console.log(`\n🔥 ${priority.toUpperCase()} Priority Results:`);
      resultsByPriority[priority].forEach(result => {
        const status = result.error ? '❌' : '✅';
        const cache = result.cached ? '📋' : '🌐';
        console.log(`   ${status} ${cache} ${result.query} (${result.duration}ms)`);
        if (!result.error) {
          console.log(`      └─ ${result.results.total} results`);
        }
      });
    }
  });
}

async function demonstrateMemorySpecificBatching() {
  console.log('\n🎯 Memory-Specific Batching');
  console.log('============================');
  
  const processor = new BatchQueryProcessor(process.env.MNEMOGRAM_API_KEY!, 3);
  
  // First, get available memories
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!);
  const memories = await client.listMemories();
  
  if (memories.length === 0) {
    console.log('⚠️  No memories found. Create some memories first.');
    return;
  }
  
  console.log(`📚 Found ${memories.length} memories:`);
  memories.slice(0, 3).forEach((memory, index) => {
    console.log(`   ${index + 1}. ${memory.name} (${memory.id})`);
  });
  
  // Create queries targeting specific memories
  const memoryIds = memories.slice(0, 2).map(m => m.id);
  const queries: BatchQuery[] = [
    { 
      id: 'targeted1', 
      query: 'technical specifications',
      memories: [memoryIds[0]],
      limit: 3 
    },
    { 
      id: 'targeted2', 
      query: 'implementation details',
      memories: [memoryIds[0]],
      limit: 3 
    },
    { 
      id: 'broad1', 
      query: 'project overview',
      // No memories specified = search all
      limit: 3 
    },
    { 
      id: 'multi1', 
      query: 'requirements analysis',
      memories: memoryIds, // Search multiple specific memories
      limit: 4 
    },
  ];
  
  console.log('\n🔍 Processing memory-specific queries...');
  const results = await processor.processBatch(queries);
  
  results.forEach(result => {
    if (!result.error) {
      const originalQuery = queries.find(q => q.id === result.id);
      const scope = originalQuery?.memories 
        ? `specific memories (${originalQuery.memories.length})`
        : 'all memories';
        
      console.log(`✅ "${result.query}" in ${scope}:`);
      console.log(`   └─ ${result.results.total} results in ${result.duration}ms`);
      
      // Show memory distribution
      const memoryDistribution: Record<string, number> = {};
      result.results.results.forEach(r => {
        memoryDistribution[r.memory_name] = (memoryDistribution[r.memory_name] || 0) + 1;
      });
      
      Object.entries(memoryDistribution).forEach(([memoryName, count]) => {
        console.log(`      ${memoryName}: ${count} results`);
      });
      console.log('');
    }
  });
}

async function demonstrateErrorHandling() {
  console.log('\n🛠️ Error Handling in Batch Operations');
  console.log('======================================');
  
  const processor = new BatchQueryProcessor(process.env.MNEMOGRAM_API_KEY!, 2);
  
  // Include some queries that might fail or have issues
  const queries: BatchQuery[] = [
    { id: 'good1', query: 'valid search query', limit: 3 },
    { id: 'empty1', query: '', limit: 3 }, // Empty query
    { id: 'good2', query: 'another valid query', limit: 3 },
    { id: 'toolong', query: 'x'.repeat(1000), limit: 3 }, // Very long query
    { id: 'good3', query: 'final valid query', limit: 3 },
  ];
  
  console.log('🧪 Processing batch with potential error conditions...');
  const results = await processor.processBatch(queries);
  
  const successfulResults = results.filter(r => !r.error);
  const failedResults = results.filter(r => r.error);
  
  console.log(`\n📊 Error Handling Results:`);
  console.log(`   Successful: ${successfulResults.length}/${results.length}`);
  console.log(`   Failed: ${failedResults.length}/${results.length}`);
  
  if (failedResults.length > 0) {
    console.log(`\n❌ Failed Queries:`);
    failedResults.forEach(result => {
      console.log(`   ${result.id}: "${result.query.substring(0, 50)}..."`);
      console.log(`      Error: ${result.error}`);
    });
  }
  
  if (successfulResults.length > 0) {
    console.log(`\n✅ Successful Queries:`);
    successfulResults.forEach(result => {
      console.log(`   ${result.id}: ${result.results.total} results (${result.duration}ms)`);
    });
  }
  
  console.log('\n💡 Batch processing continued despite individual failures!');
}

async function main() {
  console.log('⚡ Batch Recall Operations Examples');
  console.log('===================================');
  
  try {
    await demonstrateBasicBatchProcessing();
    await demonstratePriorityBatching();
    await demonstrateMemorySpecificBatching();
    await demonstrateErrorHandling();
    
    console.log('\n✅ All batch processing examples completed!');
    console.log('\n💡 Key Takeaways:');
    console.log('   • Use concurrent processing with rate limiting');
    console.log('   • Implement priority-based queuing for urgent queries');
    console.log('   • Target specific memories when possible for faster results');
    console.log('   • Handle errors gracefully without stopping the entire batch');
    console.log('   • Cache results to avoid redundant API calls');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}