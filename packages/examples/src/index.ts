import chalk from 'chalk';

// Main entry point for examples
function showUsage() {
  console.log(chalk.blue('🤖 xPay Agent Kit Examples'));
  console.log(chalk.gray('Choose an example to run:\n'));
  
  console.log(chalk.cyan('Available examples:'));
  console.log(chalk.white('  npm run multi-api-agent') + chalk.gray('    - Interactive agent with multiple APIs'));
  console.log(chalk.white('  npm run research-agent') + chalk.gray('     - Automated research scenarios'));
  console.log(chalk.white('  npm run data-agent') + chalk.gray('        - Data analysis demonstrations'));
  
  console.log(chalk.yellow('\n💡 Quick start:'));
  console.log(chalk.gray('  1. Copy .env.example to .env and add your keys'));
  console.log(chalk.gray('  2. Start the mock API: npm run dev --workspace=@xpaysh/agent-kit-mock-api'));
  console.log(chalk.gray('  3. Run any example above'));
  
  console.log(chalk.blue('\n📚 Example descriptions:'));
  
  console.log(chalk.white('\n🌐 Multi-API Agent'));
  console.log(chalk.gray('   Interactive chat agent that can:'));
  console.log(chalk.gray('   • Pay for weather data ($0.01/request)'));
  console.log(chalk.gray('   • Get crypto prices ($0.005/request)'));
  console.log(chalk.gray('   • Fetch news articles ($0.02/request)'));
  console.log(chalk.gray('   • Perform data analysis ($0.05/request)'));
  
  console.log(chalk.white('\n🔬 Research Agent'));
  console.log(chalk.gray('   Demonstrates automated research workflows:'));
  console.log(chalk.gray('   • Market research combining multiple APIs'));
  console.log(chalk.gray('   • Travel planning with weather data'));
  console.log(chalk.gray('   • Investment research with news + prices'));
  
  console.log(chalk.white('\n📊 Data Agent'));
  console.log(chalk.gray('   Shows advanced data analysis capabilities:'));
  console.log(chalk.gray('   • Statistical analysis of datasets'));
  console.log(chalk.gray('   • Correlation analysis between variables'));
  console.log(chalk.gray('   • Trend analysis with forecasting'));
  
  console.log(chalk.green('\n✨ Each example shows how agents can autonomously pay for premium services!'));
}

if (require.main === module) {
  showUsage();
}