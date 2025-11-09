import dotenv from 'dotenv';
import chalk from 'chalk';
import { X402Agent } from '@xpaysh/agent-kit-langchain';
import * as readline from 'readline';

dotenv.config();

// Configuration validation
function validateConfig() {
  const requiredEnvVars = ['OPENAI_API_KEY', 'PRIVATE_KEY'];
  const missing = requiredEnvVars.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error(chalk.red('❌ Missing required environment variables:'));
    missing.forEach(key => console.error(chalk.red(`   - ${key}`)));
    console.error(chalk.yellow('\n💡 Create a .env file with:'));
    console.error(chalk.gray('   OPENAI_API_KEY=your_openai_api_key'));
    console.error(chalk.gray('   PRIVATE_KEY=your_ethereum_private_key'));
    console.error(chalk.gray('   FACILITATOR_URL=http://localhost:3000 (optional)'));
    process.exit(1);
  }
}

async function createAgent() {
  const agent = new X402Agent({
    openaiApiKey: process.env.OPENAI_API_KEY!,
    privateKey: process.env.PRIVATE_KEY!,
    facilitatorUrl: process.env.FACILITATOR_URL || 'http://localhost:3000',
    chainId: 84532, // Base Sepolia
    spendingLimits: {
      dailyLimit: 1.0, // $1 per day
      perCallLimit: 0.1, // $0.10 per API call
    },
    enabledTools: ['weather', 'crypto', 'news', 'analysis'],
    systemPrompt: `
You are a research assistant agent that can access premium APIs to provide comprehensive information.

**Your capabilities:**
- Weather data for any location ($0.01/request)
- Real-time cryptocurrency prices ($0.005/request)  
- Latest news articles ($0.02/request)
- Advanced data analysis ($0.05/request)

**Payment behavior:**
- Always inform users about costs before making payments
- Provide cost estimates for complex requests
- Be cost-conscious but don't hesitate to pay for valuable data
- Offer to break down expensive requests into cheaper alternatives

**Response style:**
- Be helpful and informative
- Include payment receipts in your responses
- Suggest related information that might be valuable
- Always explain the value of paid data vs free alternatives
    `
  });

  return agent;
}

async function runInteractiveSession() {
  console.log(chalk.blue('🤖 Multi-API Research Agent'));
  console.log(chalk.gray('This agent can access multiple paid APIs to provide comprehensive research'));
  console.log(chalk.gray('Type "quit" to exit, "spending" to see spending report\n'));

  const agent = await createAgent();
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const askQuestion = () => {
    rl.question(chalk.cyan('Ask me anything: '), async (input) => {
      if (input.toLowerCase() === 'quit') {
        console.log(chalk.yellow('\n👋 Goodbye!'));
        rl.close();
        return;
      }

      if (input.toLowerCase() === 'spending') {
        const report = agent.getSpendingReport();
        console.log(chalk.blue('\n💰 Spending Report:'));
        console.log(chalk.gray(`Total spent: $${report.totalSpent.toFixed(4)} ${report.currency}`));
        
        Object.entries(report.tools).forEach(([tool, stats]: [string, any]) => {
          if (stats.totalSpending > 0) {
            console.log(chalk.gray(`  ${tool}: $${stats.totalSpending.toFixed(4)} (daily: $${stats.dailySpending.toFixed(4)})`));
          }
        });
        console.log();
        askQuestion();
        return;
      }

      if (!input.trim()) {
        askQuestion();
        return;
      }

      try {
        console.log(chalk.yellow('\n🔄 Processing... (this may involve payments)'));
        
        const result = await agent.invoke(input);
        
        console.log(chalk.green('\n✅ Response:'));
        console.log(result.output);
        
        if (result.totalCost > 0) {
          console.log(chalk.blue(`\n💳 Total cost: $${result.totalCost.toFixed(4)} USDC`));
          
          if (Object.keys(result.spendingBreakdown).length > 0) {
            console.log(chalk.gray('Breakdown:'));
            Object.entries(result.spendingBreakdown).forEach(([tool, cost]) => {
              console.log(chalk.gray(`  - ${tool}: $${(cost as number).toFixed(4)}`));
            });
          }
        } else {
          console.log(chalk.green('\n🆓 No payments required for this request'));
        }
        
      } catch (error: any) {
        console.error(chalk.red('\n❌ Error:'), error.message);
        
        if (error.message.includes('spending limit')) {
          console.log(chalk.yellow('💡 You can reset daily spending or increase limits in the agent configuration'));
        }
      }
      
      console.log(chalk.gray('\n' + '─'.repeat(50)));
      askQuestion();
    });
  };

  askQuestion();
}

// Example demo queries
async function runExamples() {
  console.log(chalk.blue('🎯 Running example queries...\n'));
  
  const agent = await createAgent();
  
  const examples = [
    "What's the weather like in San Francisco and current Bitcoin price?",
    "Get me the latest tech news and analyze if there are any trends",
    "What's the correlation between Bitcoin and Ethereum prices?",
  ];

  for (const [index, query] of examples.entries()) {
    console.log(chalk.cyan(`\n${index + 1}. ${query}`));
    console.log(chalk.yellow('Processing...'));
    
    try {
      const result = await agent.invoke(query);
      
      console.log(chalk.green('Response:'));
      console.log(result.output);
      
      if (result.totalCost > 0) {
        console.log(chalk.blue(`Cost: $${result.totalCost.toFixed(4)} USDC`));
      }
      
    } catch (error: any) {
      console.error(chalk.red('Error:'), error.message);
    }
    
    console.log(chalk.gray('─'.repeat(70)));
  }

  const report = agent.getSpendingReport();
  console.log(chalk.blue('\n📊 Final Spending Report:'));
  console.log(chalk.gray(`Total spent: $${report.totalSpent.toFixed(4)} ${report.currency}`));
}

// Main execution
async function main() {
  validateConfig();
  
  const mode = process.argv[2];
  
  if (mode === 'examples') {
    await runExamples();
  } else {
    await runInteractiveSession();
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n👋 Shutting down gracefully...'));
  process.exit(0);
});

if (require.main === module) {
  main().catch(error => {
    console.error(chalk.red('Fatal error:'), error);
    process.exit(1);
  });
}