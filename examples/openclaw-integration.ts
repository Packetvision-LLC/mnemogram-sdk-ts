/**
 * OpenClaw Agent Integration
 * 
 * This example demonstrates how to integrate Mnemogram with OpenClaw agents,
 * creating persistent memory across agent sessions.
 */

import { MnemogramClient } from '@mnemogram/sdk';
import fs from 'fs';
import path from 'path';

interface AgentMemoryConfig {
  agentName: string;
  sessionId: string;
  workspaceRoot: string;
  memoryNamespace: string;
}

class OpenClawMemoryIntegration {
  private client: MnemogramClient;
  private config: AgentMemoryConfig;
  
  constructor(apiKey: string, config: AgentMemoryConfig) {
    this.client = new MnemogramClient(apiKey, {
      cache: true,
      cacheTTL: 600, // 10 minutes for agent workflows
      cacheMaxEntries: 200
    });
    this.config = config;
  }
  
  /**
   * Store agent conversation or context in memory
   */
  async storeConversation(
    conversationId: string,
    messages: Array<{role: string, content: string, timestamp?: string}>,
    metadata?: Record<string, any>
  ): Promise<string> {
    const conversationText = messages.map(msg => {
      const timestamp = msg.timestamp || new Date().toISOString();
      return `[${timestamp}] ${msg.role.toUpperCase()}: ${msg.content}`;
    }).join('\n\n');
    
    const fullContent = `
# Agent Conversation Log
Agent: ${this.config.agentName}
Session: ${this.config.sessionId}
Conversation ID: ${conversationId}

## Messages
${conversationText}

## Metadata
${metadata ? JSON.stringify(metadata, null, 2) : 'None'}
    `.trim();
    
    const tempFile = path.join(this.config.workspaceRoot, `temp_conversation_${conversationId}.txt`);
    fs.writeFileSync(tempFile, fullContent);
    
    try {
      const response = await this.client.ingest(
        `${this.config.memoryNamespace}_conversation_${conversationId}`,
        `Agent conversation log for ${this.config.agentName} session ${this.config.sessionId}`,
        tempFile
      );
      
      return response.memory_id;
    } finally {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    }
  }
  
  /**
   * Store agent workspace files (code, documents, etc.)
   */
  async storeWorkspaceFile(filePath: string, description?: string): Promise<string> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    const fileName = path.basename(filePath);
    const relativePath = path.relative(this.config.workspaceRoot, filePath);
    
    const response = await this.client.ingest(
      `${this.config.memoryNamespace}_file_${fileName}`,
      description || `Workspace file: ${relativePath} from ${this.config.agentName}`,
      filePath
    );
    
    return response.memory_id;
  }
  
  /**
   * Recall relevant information based on current context
   */
  async recallContext(query: string, limit: number = 5): Promise<Array<{
    content: string;
    source: string;
    score: number;
    memoryId: string;
  }>> {
    // Add agent namespace to query for better targeting
    const contextualQuery = `${this.config.agentName} ${query}`;
    
    const results = await this.client.recall(contextualQuery, limit);
    
    return results.results.map(result => ({
      content: result.content,
      source: result.memory_name,
      score: result.score,
      memoryId: result.memory_id
    }));
  }
  
  /**
   * Store agent decision or reasoning for future reference
   */
  async storeDecision(
    decisionId: string,
    context: string,
    reasoning: string,
    decision: string,
    outcome?: string
  ): Promise<string> {
    const decisionLog = `
# Agent Decision Log
Agent: ${this.config.agentName}
Session: ${this.config.sessionId}
Decision ID: ${decisionId}
Timestamp: ${new Date().toISOString()}

## Context
${context}

## Reasoning
${reasoning}

## Decision Made
${decision}

## Outcome
${outcome || 'Pending'}
    `.trim();
    
    const tempFile = path.join(this.config.workspaceRoot, `temp_decision_${decisionId}.txt`);
    fs.writeFileSync(tempFile, decisionLog);
    
    try {
      const response = await this.client.ingest(
        `${this.config.memoryNamespace}_decision_${decisionId}`,
        `Decision log: ${decisionId} by ${this.config.agentName}`,
        tempFile
      );
      
      return response.memory_id;
    } finally {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    }
  }
  
  /**
   * Get agent's memory statistics
   */
  async getMemoryStats(): Promise<{
    totalMemories: number;
    agentSpecificMemories: number;
    sessionSpecificMemories: number;
  }> {
    const allMemories = await this.client.listMemories();
    const agentMemories = allMemories.filter(m => 
      m.name.includes(this.config.memoryNamespace)
    );
    const sessionMemories = agentMemories.filter(m => 
      m.description?.includes(this.config.sessionId)
    );
    
    return {
      totalMemories: allMemories.length,
      agentSpecificMemories: agentMemories.length,
      sessionSpecificMemories: sessionMemories.length
    };
  }
}

async function demonstrateConversationMemory() {
  console.log('\n💬 Agent Conversation Memory');
  console.log('=============================');
  
  const integration = new OpenClawMemoryIntegration(
    process.env.MNEMOGRAM_API_KEY!,
    {
      agentName: 'Cody',
      sessionId: 'session_20241212_001',
      workspaceRoot: '/tmp',
      memoryNamespace: 'cody'
    }
  );
  
  // Simulate a conversation
  const conversation = [
    {
      role: 'user',
      content: 'Can you help me create a TypeScript project with proper testing setup?',
      timestamp: '2024-12-12T10:00:00Z'
    },
    {
      role: 'assistant',
      content: 'I\'d be happy to help! Let me set up a TypeScript project with Jest testing. First, I\'ll create the package.json with the necessary dependencies...',
      timestamp: '2024-12-12T10:00:05Z'
    },
    {
      role: 'user', 
      content: 'Great! Can you also add ESLint and Prettier configuration?',
      timestamp: '2024-12-12T10:01:00Z'
    },
    {
      role: 'assistant',
      content: 'Absolutely! I\'ll add ESLint with TypeScript support and Prettier for code formatting. Here\'s the complete configuration...',
      timestamp: '2024-12-12T10:01:10Z'
    }
  ];
  
  console.log('📝 Storing conversation in memory...');
  const conversationId = await integration.storeConversation(
    'typescript_project_setup',
    conversation,
    {
      topic: 'TypeScript project setup',
      tags: ['typescript', 'testing', 'eslint', 'prettier'],
      userExperience: 'intermediate'
    }
  );
  
  console.log(`✅ Conversation stored with memory ID: ${conversationId}`);
  
  // Later, recall similar context
  console.log('\n🧠 Recalling similar conversations...');
  const similarContext = await integration.recallContext('TypeScript project setup testing');
  
  console.log(`Found ${similarContext.length} related memories:`);
  similarContext.forEach((context, index) => {
    console.log(`\n${index + 1}. ${context.source} (score: ${context.score.toFixed(3)})`);
    console.log(`   "${context.content.substring(0, 100)}..."`);
  });
}

async function demonstrateWorkspaceIntegration() {
  console.log('\n📁 Workspace File Integration');
  console.log('==============================');
  
  const integration = new OpenClawMemoryIntegration(
    process.env.MNEMOGRAM_API_KEY!,
    {
      agentName: 'Cody',
      sessionId: 'session_20241212_002', 
      workspaceRoot: '/tmp',
      memoryNamespace: 'cody_workspace'
    }
  );
  
  // Create sample workspace files
  const packageJsonContent = {
    "name": "my-typescript-app",
    "version": "1.0.0",
    "description": "A sample TypeScript application",
    "scripts": {
      "build": "tsc",
      "test": "jest",
      "lint": "eslint src --ext .ts",
      "format": "prettier --write src/**/*.ts"
    },
    "devDependencies": {
      "@types/jest": "^29.0.0",
      "@types/node": "^18.0.0",
      "jest": "^29.0.0",
      "typescript": "^4.8.0"
    }
  };
  
  const sampleCodeContent = `
/**
 * User authentication service
 * Handles login, logout, and user session management
 */
export class AuthService {
  private users: Map<string, UserInfo> = new Map();
  
  async login(email: string, password: string): Promise<AuthResult> {
    // Validate credentials
    const user = await this.validateCredentials(email, password);
    if (!user) {
      return { success: false, error: 'Invalid credentials' };
    }
    
    // Create session token
    const token = this.generateToken(user.id);
    return { success: true, token, user };
  }
  
  async logout(token: string): Promise<void> {
    // Invalidate token
    await this.invalidateToken(token);
  }
  
  private async validateCredentials(email: string, password: string): Promise<UserInfo | null> {
    // Implementation would connect to database
    return null;
  }
}
  `.trim();
  
  // Write files
  const packageJsonPath = '/tmp/package.json';
  const authServicePath = '/tmp/auth-service.ts';
  
  fs.writeFileSync(packageJsonPath, JSON.stringify(packageJsonContent, null, 2));
  fs.writeFileSync(authServicePath, sampleCodeContent);
  
  console.log('📤 Storing workspace files in memory...');
  
  try {
    const packageMemoryId = await integration.storeWorkspaceFile(
      packageJsonPath,
      'Package.json configuration for TypeScript project with testing setup'
    );
    
    const codeMemoryId = await integration.storeWorkspaceFile(
      authServicePath,
      'Authentication service implementation with user login/logout functionality'
    );
    
    console.log(`✅ Package.json stored: ${packageMemoryId}`);
    console.log(`✅ Auth service stored: ${codeMemoryId}`);
    
    // Recall code patterns
    console.log('\n🔍 Recalling authentication patterns...');
    const authPatterns = await integration.recallContext('authentication login logout user session');
    
    authPatterns.forEach((pattern, index) => {
      console.log(`\n${index + 1}. ${pattern.source} (score: ${pattern.score.toFixed(3)})`);
      console.log(`   Code snippet: ${pattern.content.substring(0, 150)}...`);
    });
    
  } finally {
    // Cleanup
    if (fs.existsSync(packageJsonPath)) fs.unlinkSync(packageJsonPath);
    if (fs.existsSync(authServicePath)) fs.unlinkSync(authServicePath);
  }
}

async function demonstrateDecisionMemory() {
  console.log('\n🤔 Agent Decision Memory');
  console.log('=========================');
  
  const integration = new OpenClawMemoryIntegration(
    process.env.MNEMOGRAM_API_KEY!,
    {
      agentName: 'Cody',
      sessionId: 'session_20241212_003',
      workspaceRoot: '/tmp',
      memoryNamespace: 'cody_decisions'
    }
  );
  
  // Store a complex decision
  console.log('💭 Storing architectural decision...');
  const decisionId = await integration.storeDecision(
    'database_choice_postgres_vs_mongodb',
    `User is building a social media application with:
- User profiles and relationships
- Content posts with comments and likes
- Real-time messaging features
- Analytics and reporting needs`,
    `Analyzed requirements:
1. Relational data (users, posts, comments) suggests SQL benefits
2. Need for ACID transactions for financial features
3. Complex queries for analytics
4. Team has strong PostgreSQL experience
5. MongoDB would require learning curve
6. PostgreSQL has better tooling for analytics`,
    `Recommendation: Use PostgreSQL with JSONB columns for flexible content storage.
This provides:
- Strong consistency for critical operations
- Flexible schema for content via JSONB
- Excellent query capabilities for analytics
- Team expertise alignment`,
    'User accepted recommendation, project proceeded with PostgreSQL'
  );
  
  console.log(`✅ Decision stored: ${decisionId}`);
  
  // Later, recall similar decisions
  console.log('\n🔍 Recalling similar architectural decisions...');
  const similarDecisions = await integration.recallContext('database choice architecture PostgreSQL MongoDB');
  
  similarDecisions.forEach((decision, index) => {
    console.log(`\n${index + 1}. ${decision.source} (score: ${decision.score.toFixed(3)})`);
    console.log(`   Decision context: ${decision.content.substring(0, 200)}...`);
  });
  
  // This helps the agent make consistent decisions over time!
  console.log('\n💡 The agent can now reference this decision for similar future situations');
}

async function demonstrateMemoryStats() {
  console.log('\n📊 Agent Memory Statistics');
  console.log('===========================');
  
  const integration = new OpenClawMemoryIntegration(
    process.env.MNEMOGRAM_API_KEY!,
    {
      agentName: 'Cody',
      sessionId: 'current_session',
      workspaceRoot: '/tmp',
      memoryNamespace: 'cody'
    }
  );
  
  const stats = await integration.getMemoryStats();
  
  console.log(`📈 Memory Statistics:`);
  console.log(`   Total memories in account: ${stats.totalMemories}`);
  console.log(`   Cody's memories: ${stats.agentSpecificMemories}`);
  console.log(`   Current session memories: ${stats.sessionSpecificMemories}`);
  
  // Show memory utilization
  const client = new MnemogramClient(process.env.MNEMOGRAM_API_KEY!);
  const usage = await client.getUsage();
  
  console.log(`\n💾 Storage Usage:`);
  console.log(`   Storage used: ${(usage.total_size_bytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   API calls today: ${usage.api_calls_today}`);
  console.log(`   Memories: ${usage.memories_count}/${usage.limits.max_memories}`);
  
  // Cache statistics
  const cacheStats = client.getCacheStats();
  console.log(`\n🚀 Cache Performance:`);
  console.log(`   Cache enabled: ${cacheStats.enabled}`);
  console.log(`   Cached entries: ${cacheStats.size}`);
}

async function main() {
  console.log('🤖 OpenClaw Agent Integration Examples');
  console.log('======================================');
  
  try {
    await demonstrateConversationMemory();
    await demonstrateWorkspaceIntegration();
    await demonstrateDecisionMemory();
    await demonstrateMemoryStats();
    
    console.log('\n✅ All OpenClaw integration examples completed!');
    console.log('\n💡 Key Benefits:');
    console.log('   • Persistent memory across agent sessions');
    console.log('   • Context-aware responses based on conversation history');
    console.log('   • Code and workspace knowledge retention');
    console.log('   • Consistent decision making over time');
    console.log('   • Multi-session learning and improvement');
    
    console.log('\n🚀 Integration Ideas:');
    console.log('   • Store SOUL.md and USER.md as memories for context');
    console.log('   • Save important workspace files automatically');
    console.log('   • Build knowledge base from successful task completions');
    console.log('   • Track decision patterns for better consistency');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}