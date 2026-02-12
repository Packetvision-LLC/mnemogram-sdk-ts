/**
 * Basic Mnemogram SDK Usage
 * 
 * This example demonstrates:
 * - Initializing the client
 * - Ingesting a memory
 * - Searching within a memory
 * - Searching across all memories (recall)
 */

import { MnemogramClient } from '@mnemogram/sdk';
import fs from 'fs';

async function main() {
  // Initialize the client
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!);
  
  try {
    console.log('🚀 Starting basic Mnemogram example...');
    
    // Create a sample document
    const sampleDoc = `
# Project Planning Document

## Overview
This document outlines the key requirements for our new AI-powered application.

## Requirements
1. User authentication system
2. Real-time data processing
3. Machine learning model integration
4. API rate limiting
5. Comprehensive logging

## Architecture
- Frontend: React with TypeScript
- Backend: Node.js with Express
- Database: PostgreSQL
- Cache: Redis
- ML Models: Python with scikit-learn

## Timeline
- Phase 1: Authentication and basic UI (2 weeks)
- Phase 2: Data processing pipeline (3 weeks)  
- Phase 3: ML integration (2 weeks)
- Phase 4: Testing and optimization (1 week)
    `.trim();
    
    // Write sample document to temporary file
    const tempFile = './temp_project_doc.txt';
    fs.writeFileSync(tempFile, sampleDoc);
    
    console.log('📄 Created sample document');
    
    // Ingest the document as a memory
    console.log('📤 Ingesting document...');
    const ingestResponse = await client.ingest(
      'Project Planning Document',
      'Contains project requirements, architecture, and timeline information',
      tempFile
    );
    
    console.log(`✅ Memory created with ID: ${ingestResponse.memory_id}`);
    
    // Wait a moment for processing (in production, check status)
    console.log('⏳ Waiting for processing...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Search within the specific memory
    console.log('🔍 Searching within the memory...');
    const searchResults = await client.search(
      ingestResponse.memory_id,
      'authentication requirements',
      5
    );
    
    console.log(`\n📊 Search Results (${searchResults.results.length} found):`);
    searchResults.results.forEach((result, index) => {
      console.log(`\n${index + 1}. Score: ${result.score.toFixed(3)}`);
      console.log(`   Content: ${result.content.substring(0, 100)}...`);
    });
    
    // Use recall to search across all memories
    console.log('\n🧠 Using recall to search all memories...');
    const recallResults = await client.recall('machine learning architecture', 3);
    
    console.log(`\n📊 Recall Results (${recallResults.results.length} found):`);
    recallResults.results.forEach((result, index) => {
      console.log(`\n${index + 1}. Memory: ${result.memory_name}`);
      console.log(`   Score: ${result.score.toFixed(3)}`);
      console.log(`   Content: ${result.content.substring(0, 100)}...`);
    });
    
    // List all memories
    console.log('\n📋 Listing all memories...');
    const memories = await client.listMemories();
    console.log(`\nYou have ${memories.length} memories:`);
    memories.forEach((memory, index) => {
      console.log(`${index + 1}. ${memory.name} (${memory.status}) - ${memory.description}`);
    });
    
    // Get usage statistics
    console.log('\n📈 Usage Statistics:');
    const usage = await client.getUsage();
    console.log(`Memories: ${usage.memories_count}/${usage.limits.max_memories}`);
    console.log(`Storage: ${(usage.total_size_bytes / 1024).toFixed(2)} KB`);
    console.log(`API calls today: ${usage.api_calls_today}/${usage.limits.max_api_calls_day}`);
    console.log(`Plan: ${usage.plan}`);
    
    // Clean up
    fs.unlinkSync(tempFile);
    console.log('\n✅ Example completed successfully!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    
    // Clean up temp file if it exists
    try {
      if (fs.existsSync('./temp_project_doc.txt')) {
        fs.unlinkSync('./temp_project_doc.txt');
      }
    } catch (cleanupError) {
      // Ignore cleanup errors
    }
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}