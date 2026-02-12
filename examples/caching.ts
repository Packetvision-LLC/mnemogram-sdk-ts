/**
 * Caching Configuration Examples
 * 
 * This example demonstrates different caching strategies and configurations
 * to optimize performance and reduce API calls.
 */

import { MnemogramClient, LRUCache } from '@mnemogram/sdk';
import fs from 'fs';

async function demonstrateBasicCaching() {
  console.log('\n🚀 Basic Caching Example');
  console.log('========================');
  
  // Enable caching with default settings (5min TTL, 100 entries)
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!, {
    cache: true
  });
  
  // Create some test queries
  const queries = [
    'machine learning algorithms',
    'data preprocessing techniques',
    'neural network architecture',
    'model evaluation metrics'
  ];
  
  console.log('🔍 Making initial queries (will hit API)...');
  const startTime = Date.now();
  
  for (const query of queries) {
    const results = await client.recall(query, 3);
    console.log(`   "${query}": ${results.results.length} results`);
  }
  
  const firstRunTime = Date.now() - startTime;
  console.log(`⏱️  First run took: ${firstRunTime}ms`);
  
  // Get cache stats
  const stats = client.getCacheStats();
  console.log(`📊 Cache stats: ${stats.size} entries, enabled: ${stats.enabled}`);
  
  console.log('\n🔄 Repeating same queries (should use cache)...');
  const cachedStartTime = Date.now();
  
  for (const query of queries) {
    const results = await client.recall(query, 3);
    console.log(`   "${query}": ${results.results.length} results (cached)`);
  }
  
  const cachedRunTime = Date.now() - cachedStartTime;
  console.log(`⏱️  Cached run took: ${cachedRunTime}ms`);
  console.log(`🚀 Speed improvement: ${(firstRunTime / cachedRunTime).toFixed(2)}x faster`);
}

async function demonstrateAdvancedCaching() {
  console.log('\n⚙️ Advanced Caching Configuration');
  console.log('=================================');
  
  // Short TTL cache for frequently changing data
  const shortCacheClient = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!, {
    cache: true,
    cacheTTL: 60,          // 1 minute TTL
    cacheMaxEntries: 50    // Smaller cache
  });
  
  // Long TTL cache for stable data
  const longCacheClient = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!, {
    cache: true, 
    cacheTTL: 3600,        // 1 hour TTL
    cacheMaxEntries: 500   // Larger cache
  });
  
  console.log('📊 Short TTL client - good for dynamic content:');
  const shortStats = shortCacheClient.getCacheStats();
  console.log(`   TTL: 60s, Max entries: 50, Current size: ${shortStats.size}`);
  
  console.log('📊 Long TTL client - good for stable reference data:');
  const longStats = longCacheClient.getCacheStats();
  console.log(`   TTL: 3600s, Max entries: 500, Current size: ${longStats.size}`);
  
  // Demonstrate different use cases
  console.log('\n🔍 Using short cache for user-specific queries...');
  await shortCacheClient.recall('recent user feedback', 5);
  
  console.log('📚 Using long cache for reference documentation...');
  await longCacheClient.recall('API documentation specifications', 5);
  
  // Show cache management
  console.log('\n🧹 Cache Management:');
  
  // Clear specific cache
  shortCacheClient.clearCache();
  console.log('   Cleared short TTL cache');
  
  const clearedStats = shortCacheClient.getCacheStats();
  console.log(`   Short cache size after clear: ${clearedStats.size}`);
}

async function demonstrateCachePatterns() {
  console.log('\n🎯 Cache Usage Patterns');
  console.log('======================');
  
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!, {
    cache: true,
    cacheTTL: 300,
    cacheMaxEntries: 100
  });
  
  // Pattern 1: Pre-warming cache with common queries
  console.log('🔥 Pre-warming cache with common queries...');
  const commonQueries = [
    'project requirements',
    'technical specifications', 
    'user authentication',
    'database schema',
    'API endpoints'
  ];
  
  const warmupPromises = commonQueries.map(query => 
    client.recall(query, 5).catch(error => {
      console.log(`   Warning: Could not cache "${query}": ${error.message}`);
      return { results: [], total: 0 };
    })
  );
  
  await Promise.all(warmupPromises);
  console.log(`   Pre-warmed ${commonQueries.length} common queries`);
  
  // Pattern 2: Batch processing with cache benefits
  console.log('\n📦 Batch processing with cache optimization...');
  
  const batchQueries = [
    'authentication methods',      // New query
    'project requirements',        // Should be cached
    'security protocols',          // New query  
    'database schema',            // Should be cached
    'testing strategies'           // New query
  ];
  
  let cacheHits = 0;
  const batchStartTime = Date.now();
  
  for (const [index, query] of batchQueries.entries()) {
    const queryStartTime = Date.now();
    await client.recall(query, 3);
    const queryTime = Date.now() - queryStartTime;
    
    // Assume queries under 50ms are likely cached
    if (queryTime < 50) {
      cacheHits++;
      console.log(`   ${index + 1}. "${query}" (${queryTime}ms) ✅ CACHED`);
    } else {
      console.log(`   ${index + 1}. "${query}" (${queryTime}ms) 🌐 API`);
    }
  }
  
  const batchTime = Date.now() - batchStartTime;
  console.log(`📊 Batch completed in ${batchTime}ms with ${cacheHits}/${batchQueries.length} cache hits`);
  
  // Pattern 3: Cache invalidation strategy
  console.log('\n🔄 Cache Invalidation Strategy...');
  console.log('   Scenario: New content added, need to refresh relevant caches');
  
  // Simulate adding new content
  const newContent = `
# New Feature: Advanced Search

## Overview
We've added advanced search capabilities with filters and sorting options.

## Features
- Semantic search with embeddings
- Filter by content type and date
- Sort by relevance or chronological order
- Real-time search suggestions

## Implementation
Uses vector similarity search with FAISS indexing for fast retrieval.
  `.trim();
  
  const tempFile = `./temp_feature_${Date.now()}.txt`;
  fs.writeFileSync(tempFile, newContent);
  
  console.log('📤 Adding new content (this invalidates related caches)...');
  
  try {
    const response = await client.ingest(
      'Advanced Search Feature Documentation',
      'Documentation for new advanced search capabilities',
      tempFile
    );
    
    console.log(`   ✅ Added memory: ${response.memory_id}`);
    
    // Clear cache to ensure fresh results include new content
    client.clearCache();
    console.log('   🧹 Cleared cache to ensure fresh results');
    
    // Now subsequent searches will include the new content
    console.log('   🔍 Searching with fresh cache...');
    const freshResults = await client.recall('search features capabilities', 3);
    console.log(`   Found ${freshResults.results.length} results (including new content)`);
    
    fs.unlinkSync(tempFile);
    
  } catch (error) {
    console.log(`   Error: ${error.message}`);
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }
}

async function demonstrateCustomCacheLogic() {
  console.log('\n🔧 Custom Cache Logic');
  console.log('=====================');
  
  // Example of custom cache implementation using the LRUCache directly
  const customCache = new LRUCache<any>({
    ttl: 600,      // 10 minutes
    maxEntries: 50
  });
  
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!);
  
  // Custom caching wrapper
  async function cachedRecall(query: string, limit: number = 5) {
    const cacheKey = `recall:${query}:${limit}`;
    
    // Check cache first
    const cached = customCache.get(cacheKey);
    if (cached) {
      console.log(`   📋 Cache hit for: "${query}"`);
      return cached;
    }
    
    // Not cached, make API call
    console.log(`   🌐 API call for: "${query}"`);
    const result = await client.recall(query, limit);
    
    // Store in cache
    customCache.set(cacheKey, result);
    
    return result;
  }
  
  console.log('🔍 Using custom cache wrapper...');
  
  // First call - will hit API
  await cachedRecall('custom caching example');
  
  // Second call - will use cache
  await cachedRecall('custom caching example');
  
  console.log(`📊 Custom cache size: ${customCache.size()} entries`);
  
  // Demonstrate TTL expiration
  console.log('\n⏰ Cache expiration example...');
  console.log('   (In production, entries would expire after 10 minutes)');
  
  // Manual cleanup
  customCache.clear();
  console.log('   🧹 Custom cache cleared');
}

async function main() {
  console.log('💾 Caching Configuration Examples');
  console.log('==================================\n');
  
  try {
    // Run all caching examples
    await demonstrateBasicCaching();
    await demonstrateAdvancedCaching();
    await demonstrateCachePatterns();
    await demonstrateCustomCacheLogic();
    
    console.log('\n✅ All caching examples completed!');
    console.log('\n💡 Key Takeaways:');
    console.log('   • Enable caching for read-heavy workloads');
    console.log('   • Use shorter TTL for dynamic content');
    console.log('   • Use longer TTL for stable reference data');
    console.log('   • Clear cache after adding new content');
    console.log('   • Monitor cache hit rates for optimization');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}