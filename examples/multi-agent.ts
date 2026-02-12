/**
 * Multi-Agent Memory Sharing
 * 
 * This example demonstrates how multiple agents can share memories
 * and build upon each other's knowledge.
 */

import { MnemogramClient, Memory } from '@mnemogram/sdk';
import fs from 'fs';

// Agent configurations
const agents = {
  researcher: {
    name: 'ResearchAgent',
    apiKey: process.env.MNEMOGRAM_API_KEY!,
    role: 'Research and information gathering'
  },
  analyst: {
    name: 'AnalysisAgent', 
    apiKey: process.env.MNEMOGRAM_API_KEY!, // In practice, might have different keys
    role: 'Data analysis and insights'
  },
  writer: {
    name: 'WriterAgent',
    apiKey: process.env.MNEMOGRAM_API_KEY!,
    role: 'Content creation and documentation'
  }
};

interface AgentContext {
  name: string;
  client: MnemogramClient;
  role: string;
  memories: string[]; // Memory IDs this agent has created
}

async function initializeAgents(): Promise<Record<string, AgentContext>> {
  const contexts: Record<string, AgentContext> = {};
  
  for (const [key, config] of Object.entries(agents)) {
    contexts[key] = {
      name: config.name,
      client: new MnemogramClient(config.apiKey, { cache: true }),
      role: config.role,
      memories: []
    };
  }
  
  return contexts;
}

async function researcherGathersData(agent: AgentContext): Promise<void> {
  console.log(`\n🔬 ${agent.name} - Gathering market research data...`);
  
  const marketData = `
# AI Market Research Report 2024

## Market Size
The global AI market was valued at $454.12 billion in 2023 and is expected to grow at a CAGR of 19.1% from 2023 to 2030.

## Key Segments
1. Machine Learning: $31.36 billion (2023)
2. Natural Language Processing: $18.04 billion (2023)  
3. Computer Vision: $15.12 billion (2023)
4. Robotics: $11.98 billion (2023)

## Leading Companies
- Microsoft: $13.4 billion AI revenue
- Google: $11.2 billion AI revenue
- Amazon: $9.8 billion AI revenue
- IBM: $3.1 billion AI revenue

## Growth Drivers
- Increased enterprise adoption
- Advancements in deep learning
- Cloud computing infrastructure
- Government investments in AI research
  `.trim();
  
  // Create temporary file and ingest
  const tempFile = `./temp_research_${Date.now()}.txt`;
  fs.writeFileSync(tempFile, marketData);
  
  const response = await agent.client.ingest(
    'AI Market Research 2024',
    'Comprehensive market analysis including size, segments, and key players',
    tempFile
  );
  
  agent.memories.push(response.memory_id);
  fs.unlinkSync(tempFile);
  
  console.log(`   ✅ Created memory: ${response.memory_id}`);
}

async function analystAnalyzesData(agent: AgentContext, allAgents: Record<string, AgentContext>): Promise<void> {
  console.log(`\n📊 ${agent.name} - Analyzing market trends...`);
  
  // First, discover what research data is available
  const insights = await agent.client.recall('AI market growth trends revenue', 10);
  
  console.log(`   Found ${insights.results.length} relevant data points`);
  
  // Create analysis based on discovered data
  const analysis = `
# AI Market Analysis & Insights

## Key Findings from Research
Based on comprehensive market research, several critical trends emerge:

## Growth Analysis
The 19.1% CAGR indicates explosive growth, driven by:
- Enterprise digital transformation
- Increased computational power availability
- Mature cloud infrastructure
- Government AI initiatives

## Competitive Landscape
Top tier dominance by Microsoft ($13.4B), Google ($11.2B), and Amazon ($9.8B) suggests:
- Market consolidation around cloud giants
- Barrier to entry increasing for new players
- Significant R&D investment requirements

## Strategic Recommendations
1. Focus on niche specialized applications
2. Partner with major cloud providers
3. Invest heavily in talent acquisition
4. Consider vertical-specific solutions

## Risk Factors
- Potential regulation changes
- Talent shortage in AI/ML expertise
- High infrastructure costs
- Market saturation in some segments
  `.trim();
  
  const tempFile = `./temp_analysis_${Date.now()}.txt`;
  fs.writeFileSync(tempFile, analysis);
  
  const response = await agent.client.ingest(
    'AI Market Analysis & Strategic Insights',
    'In-depth analysis of market trends with strategic recommendations',
    tempFile
  );
  
  agent.memories.push(response.memory_id);
  fs.unlinkSync(tempFile);
  
  console.log(`   ✅ Created analysis memory: ${response.memory_id}`);
  
  // Show how analysis builds on research
  const researchContext = insights.results.slice(0, 2);
  console.log('   📈 Analysis built upon:');
  researchContext.forEach(result => {
    console.log(`     - ${result.memory_name}: ${result.content.substring(0, 60)}...`);
  });
}

async function writerCreatesContent(agent: AgentContext): Promise<void> {
  console.log(`\n📝 ${agent.name} - Creating executive summary...`);
  
  // Gather insights from both research and analysis
  const allInsights = await agent.client.recall(
    'AI market strategic recommendations executive summary',
    8
  );
  
  console.log(`   Incorporating ${allInsights.results.length} data sources`);
  
  const executiveSummary = `
# Executive Summary: AI Market Opportunity

## Overview
The artificial intelligence market presents unprecedented growth opportunities, with the global market reaching $454.12 billion in 2023 and projected 19.1% CAGR through 2030.

## Strategic Position
Our analysis reveals three key strategic opportunities:

### 1. Market Dynamics
- Explosive growth phase with strong fundamentals
- Enterprise adoption accelerating across all sectors
- Cloud infrastructure enabling rapid deployment

### 2. Competitive Landscape  
- Consolidation around major cloud providers
- Microsoft, Google, Amazon capturing majority market share
- Significant opportunities in specialized verticals

### 3. Investment Priorities
Based on comprehensive market analysis:
- Focus on niche AI applications with high barriers to entry
- Strategic partnerships with cloud infrastructure providers
- Heavy investment in AI/ML talent acquisition
- Vertical-specific solutions development

## Financial Projections
Conservative estimates suggest 15-20% annual growth achievable through focused execution of recommended strategies.

## Risk Assessment
Primary risks include regulatory changes, talent shortage, and market saturation in commoditized segments.

## Recommendations
Immediate action required on talent acquisition and cloud partnership establishment to capitalize on market timing.
  `.trim();
  
  const tempFile = `./temp_summary_${Date.now()}.txt`;
  fs.writeFileSync(tempFile, executiveSummary);
  
  const response = await agent.client.ingest(
    'AI Market Executive Summary',
    'Executive summary combining research data and strategic analysis',
    tempFile
  );
  
  agent.memories.push(response.memory_id);
  fs.unlinkSync(tempFile);
  
  console.log(`   ✅ Created executive summary: ${response.memory_id}`);
  
  // Show synthesis of multiple sources
  const sourceMemories = new Set(allInsights.results.map(r => r.memory_name));
  console.log('   📋 Summary synthesized from:');
  sourceMemories.forEach(memoryName => {
    console.log(`     - ${memoryName}`);
  });
}

async function demonstrateKnowledgeSharing(agents: Record<string, AgentContext>): Promise<void> {
  console.log('\n🧠 Demonstrating shared knowledge access...');
  
  // Each agent can access the collective knowledge
  for (const [key, agent] of Object.entries(agents)) {
    console.log(`\n${agent.name} searching for "strategic recommendations":`);
    
    const results = await agent.client.recall('strategic recommendations AI market', 3);
    
    results.results.forEach((result, index) => {
      console.log(`  ${index + 1}. ${result.memory_name} (score: ${result.score.toFixed(3)})`);
      console.log(`     "${result.content.substring(0, 80)}..."`);
    });
  }
}

async function showCollectiveMemories(agents: Record<string, AgentContext>): Promise<void> {
  console.log('\n📚 Collective Memory Summary:');
  
  // Use one client to list all memories (they're shared across the account)
  const allMemories = await agents.researcher.client.listMemories();
  
  console.log(`\nTotal memories created: ${allMemories.length}`);
  allMemories.forEach((memory, index) => {
    console.log(`${index + 1}. ${memory.name}`);
    console.log(`   ${memory.description}`);
    console.log(`   Status: ${memory.status}, Created: ${new Date(memory.created_at).toLocaleString()}`);
    console.log('');
  });
  
  // Show memory ownership tracking
  console.log('Memory creation by agent:');
  Object.entries(agents).forEach(([key, agent]) => {
    console.log(`  ${agent.name}: ${agent.memories.length} memories`);
  });
}

async function main() {
  console.log('🤖 Multi-Agent Memory Sharing Example\n');
  
  try {
    // Initialize all agents
    const agentContexts = await initializeAgents();
    
    // Simulate collaborative workflow
    console.log('🔄 Starting collaborative workflow...');
    
    // Step 1: Researcher gathers data
    await researcherGathersData(agentContexts.researcher);
    
    // Wait for processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 2: Analyst analyzes the research
    await analystAnalyzesData(agentContexts.analyst, agentContexts);
    
    // Wait for processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 3: Writer creates executive summary
    await writerCreatesContent(agentContexts.writer);
    
    // Wait for processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 4: Demonstrate knowledge sharing
    await demonstrateKnowledgeSharing(agentContexts);
    
    // Step 5: Show collective memories
    await showCollectiveMemories(agentContexts);
    
    console.log('\n✅ Multi-agent collaboration completed successfully!');
    console.log('\n💡 Key Takeaway: Each agent contributed specialized knowledge,');
    console.log('   and all agents can access the collective intelligence.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}