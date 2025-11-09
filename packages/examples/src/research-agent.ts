import dotenv from 'dotenv';
import chalk from 'chalk';
import { X402Agent } from '@xpaysh/agent-kit-langchain';

dotenv.config();

async function runResearchAgent() {
  console.log(chalk.blue('🔬 Research Agent Demo'));
  console.log(chalk.gray('Autonomous agent that pays for premium research data\n'));

  const agent = new X402Agent({
    openaiApiKey: process.env.OPENAI_API_KEY!,
    privateKey: process.env.PRIVATE_KEY!,
    facilitatorUrl: process.env.FACILITATOR_URL || 'http://localhost:3000',
    spendingLimits: {
      dailyLimit: 0.5, // $0.50 per day for this demo
      perCallLimit: 0.05, // $0.05 per API call
    },
    enabledTools: ['weather', 'crypto', 'news'],
    systemPrompt: `
You are a research agent focused on gathering and synthesizing information from multiple premium sources.

Your goal is to provide comprehensive, well-researched answers by combining data from:
- Weather APIs for location-based insights
- Cryptocurrency APIs for financial data  
- News APIs for current events and trends

Always explain your payment decisions and provide value justification for each API call.
    `
  });

  // Research scenarios
  const scenarios = [
    {
      title: "Market Research",
      query: "I'm planning a crypto conference in San Francisco next month. What's the weather forecast, current crypto market sentiment from news, and Bitcoin price trends?",
      expectedCost: 0.035 // weather + news + crypto
    },
    {
      title: "Travel Planning", 
      query: "What's the weather like in New York and London today? I'm deciding where to travel for business.",
      expectedCost: 0.02 // two weather calls
    },
    {
      title: "Investment Research",
      query: "Get me the latest news about Ethereum and its current price. I'm considering an investment.",
      expectedCost: 0.025 // news + crypto
    }
  ];

  for (const scenario of scenarios) {
    console.log(chalk.cyan(`\n📋 Scenario: ${scenario.title}`));
    console.log(chalk.gray(`Query: ${scenario.query}`));
    console.log(chalk.gray(`Expected cost: ~$${scenario.expectedCost}`));
    console.log(chalk.yellow('\n🤖 Agent thinking and making payments...'));

    try {
      const startTime = Date.now();
      const result = await agent.invoke(scenario.query);
      const duration = Date.now() - startTime;

      console.log(chalk.green('\n✅ Research Complete:'));
      console.log(result.output);
      
      console.log(chalk.blue('\n💰 Payment Summary:'));
      console.log(chalk.gray(`  Total cost: $${result.totalCost.toFixed(4)} USDC`));
      console.log(chalk.gray(`  Processing time: ${duration}ms`));
      
      if (Object.keys(result.spendingBreakdown).length > 0) {
        console.log(chalk.gray('  API calls:'));
        Object.entries(result.spendingBreakdown).forEach(([tool, cost]) => {
          console.log(chalk.gray(`    - ${tool}: $${(cost as number).toFixed(4)}`));
        });
      }

    } catch (error: any) {
      console.error(chalk.red('\n❌ Research failed:'), error.message);
    }

    console.log(chalk.gray('\n' + '═'.repeat(80)));
  }

  // Final spending report
  const report = agent.getSpendingReport();
  console.log(chalk.blue('\n📊 Research Session Summary:'));
  console.log(chalk.gray(`Total research budget used: $${report.totalSpent.toFixed(4)} ${report.currency}`));
  console.log(chalk.gray(`Remaining daily budget: $${(0.5 - report.totalSpent).toFixed(4)}`));
  
  console.log(chalk.green('\n✨ Research agent demonstration complete!'));
  console.log(chalk.gray('The agent successfully paid for premium data to provide comprehensive research.'));
}

if (require.main === module) {
  runResearchAgent().catch(error => {
    console.error(chalk.red('Demo failed:'), error);
    process.exit(1);
  });
}