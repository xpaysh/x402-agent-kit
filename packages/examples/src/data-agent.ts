import dotenv from 'dotenv';
import chalk from 'chalk';
import { X402Agent } from '@xpaysh/agent-kit-langchain';

dotenv.config();

async function runDataAnalysisDemo() {
  console.log(chalk.blue('📊 Data Analysis Agent Demo'));
  console.log(chalk.gray('Agent that pays for premium data analysis services\n'));

  const agent = new X402Agent({
    openaiApiKey: process.env.OPENAI_API_KEY!,
    privateKey: process.env.PRIVATE_KEY!,
    facilitatorUrl: process.env.FACILITATOR_URL || 'http://localhost:3000',
    spendingLimits: {
      dailyLimit: 0.3, // $0.30 for analysis demo
      perCallLimit: 0.1, // Higher limit for analysis calls
    },
    enabledTools: ['analysis', 'crypto'], // Focus on analysis and supporting data
    systemPrompt: `
You are a data analysis specialist agent that can perform advanced statistical analysis on datasets.

Your capabilities include:
- Statistical analysis of numerical data ($0.05/request)
- Correlation analysis between variables ($0.05/request)  
- Trend analysis and forecasting ($0.05/request)
- Real-time data retrieval for analysis ($0.005/request)

Always explain the value of the analysis you're performing and provide actionable insights.
    `
  });

  // Sample datasets for analysis
  const datasets = {
    sales: [1200, 1350, 1180, 1420, 1560, 1380, 1640, 1720, 1590, 1810],
    temperatures: [18, 22, 19, 25, 28, 24, 30, 27, 23, 21],
    cryptoPrices: [45000, 47200, 44800, 48100, 51200, 49800, 52400, 54100, 50900, 53700]
  };

  const analysisScenarios = [
    {
      title: "Sales Performance Analysis",
      query: `Analyze this sales data for the past 10 months: ${JSON.stringify(datasets.sales)}. I need to understand the trends and forecast next month's performance.`,
      type: "trend"
    },
    {
      title: "Temperature Correlation Study", 
      query: `I have temperature data: ${JSON.stringify(datasets.temperatures)} and sales data: ${JSON.stringify(datasets.sales)}. Are these correlated? Does weather affect my business?`,
      type: "correlation"
    },
    {
      title: "Crypto Price Statistics",
      query: `Analyze the statistical properties of this Bitcoin price data: ${JSON.stringify(datasets.cryptoPrices)}. What insights can you provide about volatility and trends?`,
      type: "statistical"
    }
  ];

  for (const scenario of analysisScenarios) {
    console.log(chalk.cyan(`\n📈 Analysis: ${scenario.title}`));
    console.log(chalk.gray(`Type: ${scenario.type} analysis`));
    console.log(chalk.yellow('\n🔄 Agent performing paid analysis...'));

    try {
      const startTime = Date.now();
      const result = await agent.invoke(scenario.query);
      const duration = Date.now() - startTime;

      console.log(chalk.green('\n✅ Analysis Complete:'));
      console.log(result.output);
      
      console.log(chalk.blue('\n💳 Analysis Cost:'));
      console.log(chalk.gray(`  Total cost: $${result.totalCost.toFixed(4)} USDC`));
      console.log(chalk.gray(`  Processing time: ${duration}ms`));
      
      if (Object.keys(result.spendingBreakdown).length > 0) {
        console.log(chalk.gray('  Services used:'));
        Object.entries(result.spendingBreakdown).forEach(([tool, cost]) => {
          console.log(chalk.gray(`    - ${tool}: $${(cost as number).toFixed(4)}`));
        });
      }

    } catch (error: any) {
      console.error(chalk.red('\n❌ Analysis failed:'), error.message);
    }

    console.log(chalk.gray('\n' + '─'.repeat(70)));
  }

  // Advanced multi-step analysis
  console.log(chalk.cyan('\n🎯 Advanced Multi-Step Analysis'));
  console.log(chalk.gray('Combining real-time data with custom analysis'));

  try {
    const complexQuery = `
First, get the current Bitcoin price. Then analyze the correlation between 
the historical Bitcoin prices ${JSON.stringify(datasets.cryptoPrices)} and this current price data. 
Finally, provide a trend analysis with forecasting.
    `;

    console.log(chalk.yellow('\n🤖 Agent executing complex multi-step analysis...'));
    
    const result = await agent.invoke(complexQuery);
    
    console.log(chalk.green('\n✅ Complex Analysis Complete:'));
    console.log(result.output);
    
    console.log(chalk.blue('\n💰 Multi-Step Analysis Cost:'));
    console.log(chalk.gray(`  Total cost: $${result.totalCost.toFixed(4)} USDC`));
    
  } catch (error: any) {
    console.error(chalk.red('\n❌ Complex analysis failed:'), error.message);
  }

  // Final report
  const report = agent.getSpendingReport();
  console.log(chalk.blue('\n📋 Data Analysis Session Report:'));
  console.log(chalk.gray(`Total analysis budget used: $${report.totalSpent.toFixed(4)} ${report.currency}`));
  console.log(chalk.gray(`Average cost per analysis: $${(report.totalSpent / analysisScenarios.length).toFixed(4)}`));
  
  console.log(chalk.green('\n🎉 Data analysis demonstration complete!'));
  console.log(chalk.gray('The agent successfully paid for professional-grade data analysis services.'));
}

if (require.main === module) {
  runDataAnalysisDemo().catch(error => {
    console.error(chalk.red('Demo failed:'), error);
    process.exit(1);
  });
}