import { AgentExecutor, createOpenAIFunctionsAgent } from 'langchain/agents';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { AgentPaymentConfig } from '@xpaysh/agent-kit-core';
import { X402Tool, WeatherTool, CryptoPriceTool, NewsApiTool, DataAnalysisTool } from './tools';

export interface X402AgentConfig extends AgentPaymentConfig {
  openaiApiKey: string;
  modelName?: string;
  temperature?: number;
  enabledTools?: ('weather' | 'crypto' | 'news' | 'analysis')[];
  customTools?: X402Tool[];
  systemPrompt?: string;
}

export class X402Agent {
  private agent: AgentExecutor;
  private tools: X402Tool[];
  private llm: ChatOpenAI;

  constructor(config: X402AgentConfig) {
    this.llm = new ChatOpenAI({
      apiKey: config.openaiApiKey,
      modelName: config.modelName || 'gpt-4o-mini',
      temperature: config.temperature || 0.1,
    });

    // Initialize tools based on configuration
    this.tools = [];
    const enabledTools = config.enabledTools || ['weather', 'crypto', 'news', 'analysis'];
    
    if (enabledTools.includes('weather')) {
      this.tools.push(new WeatherTool(config));
    }
    if (enabledTools.includes('crypto')) {
      this.tools.push(new CryptoPriceTool(config));
    }
    if (enabledTools.includes('news')) {
      this.tools.push(new NewsApiTool(config));
    }
    if (enabledTools.includes('analysis')) {
      this.tools.push(new DataAnalysisTool(config));
    }

    // Add custom tools if provided
    if (config.customTools) {
      this.tools.push(...config.customTools);
    }

    this.initializeAgent(config.systemPrompt);
  }

  private async initializeAgent(customSystemPrompt?: string) {
    const systemPrompt = customSystemPrompt || `
You are an AI agent capable of making autonomous payments to access premium APIs and services.

**Payment Guidelines:**
- You can spend money to access high-quality data and services
- Always inform the user about costs before making payments
- Be mindful of spending limits and provide cost breakdowns
- Prioritize free alternatives when available, but don't hesitate to pay for superior data

**Available Paid Services:**
- Weather API: $0.01 per request - Current weather for any location
- Crypto Prices: $0.005 per request - Real-time cryptocurrency data  
- News API: $0.02 per request - Latest news articles
- Data Analysis: $0.05 per request - Advanced data processing

**Spending Behavior:**
- Always explain what you're purchasing and why
- Provide cost estimates upfront
- Offer alternatives if costs seem high
- Track and report your spending

Be helpful, cost-conscious, and transparent about all payments.
    `;

    const prompt = ChatPromptTemplate.fromMessages([
      ['system', systemPrompt],
      ['human', '{input}'],
      ['placeholder', '{agent_scratchpad}'],
    ]);

    const agent = await createOpenAIFunctionsAgent({
      llm: this.llm,
      tools: this.tools,
      prompt,
    });

    this.agent = new AgentExecutor({
      agent,
      tools: this.tools,
      verbose: true,
      returnIntermediateSteps: true,
    });
  }

  async invoke(input: string): Promise<{
    output: string;
    totalCost: number;
    spendingBreakdown: Record<string, number>;
    intermediateSteps?: any[];
  }> {
    const result = await this.agent.invoke({ input });
    
    // Calculate total spending across all tools
    let totalCost = 0;
    const spendingBreakdown: Record<string, number> = {};
    
    for (const tool of this.tools) {
      const stats = tool.getSpendingStats();
      const toolCost = stats.dailySpending;
      if (toolCost > 0) {
        spendingBreakdown[tool.name] = toolCost;
        totalCost += toolCost;
      }
    }

    return {
      output: result.output,
      totalCost,
      spendingBreakdown,
      intermediateSteps: result.intermediateSteps,
    };
  }

  async stream(input: string) {
    return this.agent.stream({ input });
  }

  getSpendingReport() {
    const report: Record<string, any> = {};
    let totalSpent = 0;

    for (const tool of this.tools) {
      const stats = tool.getSpendingStats();
      report[tool.name] = stats;
      totalSpent += stats.totalSpending;
    }

    return {
      tools: report,
      totalSpent,
      currency: 'USDC'
    };
  }

  resetSpendingStats() {
    for (const tool of this.tools) {
      tool.getSpendingStats(); // This will reset daily stats if needed
    }
  }
}