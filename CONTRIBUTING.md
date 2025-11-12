# Contributing to {xpay✦} Agent Kit

Thank you for your interest in contributing to {xpay✦} Agent Kit! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and pnpm 8+
- Docker and Docker Compose
- Git
- Basic knowledge of TypeScript, LangChain, and blockchain payments

### Development Setup

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/your-username/agent-kit.git
   cd agent-kit
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env with your test keys
   ```

4. **Start development environment**
   ```bash
   npm run docker:up
   npm run dev
   ```

## 📋 How to Contribute

### Types of Contributions

We welcome various types of contributions:

- **🐛 Bug fixes** - Fix issues in existing code
- **✨ New features** - Add new agent tools, payment methods, or integrations
- **📚 Documentation** - Improve docs, examples, or guides
- **🧪 Tests** - Add or improve test coverage
- **🎨 Examples** - Create new agent examples or use cases
- **🔧 DevEx** - Improve developer experience and tooling

### Contribution Process

1. **Check existing issues** - Look for related issues or create a new one
2. **Create a branch** - Use descriptive branch names like `feature/new-tool` or `fix/payment-bug`
3. **Make your changes** - Follow our coding standards (see below)
4. **Write tests** - Ensure your changes are well-tested
5. **Update docs** - Update README, docs, or examples as needed
6. **Submit a PR** - Create a pull request with a clear description

## 🏗️ Project Structure

```
x402-agent-kit/
├── packages/
│   ├── core/           # Core payment utilities
│   ├── langchain/      # LangChain integration
│   ├── mock-api/       # Test API server
│   └── examples/       # Agent examples
├── apps/
│   └── demo/           # Demo web application
├── docker/             # Docker configurations
└── docs/               # Documentation
```

## 🎯 Coding Standards

### TypeScript Guidelines

- **Type Safety**: Use strict TypeScript settings
- **Interfaces**: Prefer interfaces over types for object shapes
- **Exports**: Use named exports, avoid default exports
- **Error Handling**: Use proper error types and handling

```typescript
// Good
export interface PaymentConfig {
  amount: string;
  currency: string;
}

export class PaymentError extends Error {
  constructor(message: string, public code: string) {
    super(message);
  }
}

// Avoid
export default class Payment {
  // ...
}
```

### Code Style

- **Formatting**: Use Prettier (automated)
- **Linting**: Follow ESLint rules
- **Naming**: Use camelCase for variables, PascalCase for classes
- **Comments**: Write clear, concise comments for complex logic

### Security Guidelines

- **No Secrets**: Never commit private keys or API keys
- **Testnet Only**: Use testnet for all development and examples
- **Input Validation**: Validate all user inputs
- **Error Messages**: Don't expose sensitive information in errors

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm run test

# Run tests for specific package
npm run test --workspace=@xpaysh/agent-kit-core

# Run tests with coverage
npm run test -- --coverage
```

### Writing Tests

- **Unit Tests**: Test individual functions and classes
- **Integration Tests**: Test component interactions
- **E2E Tests**: Test complete user flows

```typescript
// Example test structure
describe('X402AgentClient', () => {
  let client: X402AgentClient;

  beforeEach(() => {
    client = new X402AgentClient({
      privateKey: 'test-key',
      facilitatorUrl: 'http://localhost:3000'
    });
  });

  it('should handle payment requests', async () => {
    // Test implementation
  });
});
```

## 📝 Documentation

### Documentation Standards

- **Clear Examples**: Include working code examples
- **Step-by-Step**: Break complex processes into steps
- **Links**: Link to relevant external documentation
- **Updates**: Keep docs in sync with code changes

### Types of Documentation

- **README**: High-level overview and quick start
- **API Docs**: Detailed function/class documentation
- **Guides**: Step-by-step tutorials
- **Examples**: Working code samples

## 🚦 Pull Request Guidelines

### PR Requirements

- **Clear Title**: Describe what the PR does
- **Description**: Explain the changes and why they're needed
- **Tests**: Include tests for new functionality
- **Documentation**: Update relevant documentation
- **No Breaking Changes**: Avoid breaking changes in patches

### PR Template

```markdown
## What does this PR do?
Brief description of changes

## Why is this change needed?
Explain the motivation

## Testing
- [ ] Added new tests
- [ ] All tests pass
- [ ] Manual testing completed

## Documentation
- [ ] Updated README if needed
- [ ] Updated API docs if needed
- [ ] Added/updated examples if needed
```

### Review Process

1. **Automated Checks**: CI/CD runs tests and linting
2. **Code Review**: Maintainers review the code
3. **Feedback**: Address any requested changes
4. **Approval**: PR is approved and merged

## 📦 Package Development

### Adding New Packages

1. Create package directory in `packages/`
2. Add `package.json` with workspace dependencies
3. Add to root `package.json` workspaces
4. Update Turbo configuration
5. Add tests and documentation

### Adding New Tools

Tools should extend the base `X402Tool` class:

```typescript
export class CustomTool extends X402Tool {
  constructor(config: Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'>) {
    super({
      ...config,
      toolName: 'custom_tool',
      toolDescription: 'Description of what this tool does ($cost/request)',
      apiUrl: 'https://api.example.com/endpoint'
    });
  }
}
```

## 🌍 Community

### Communication

- **GitHub Issues**: For bug reports and feature requests
- **Discussions**: For questions and general discussion
- **Discord**: [{xpay✦} Community](https://discord.gg/xpay) for real-time chat

### Code of Conduct

- **Be Respectful**: Treat all contributors with respect
- **Be Helpful**: Help others learn and contribute
- **Be Constructive**: Provide constructive feedback
- **Be Inclusive**: Welcome contributors of all backgrounds

## 📄 License

By contributing to {xpay✦} Agent Kit, you agree that your contributions will be licensed under the MIT License.

## 🏆 Recognition

Contributors are recognized in:
- **Contributors list** in README
- **Release notes** for significant contributions
- **Special thanks** in project announcements

Thank you for contributing to {xpay✦} Agent Kit! 🚀