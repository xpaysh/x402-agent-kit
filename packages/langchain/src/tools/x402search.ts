import { X402Tool, X402ToolConfig } from '../tools';

const X402SEARCH_URL = 'https://x402search.xyz/v1/search';

export type X402SearchToolConfig = Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'> & {
  limit?: number;
};

export class X402SearchTool extends X402Tool {
  constructor(config: X402SearchToolConfig) {
    super({
      ...config,
      toolName: 'search_apis',
      toolDescription: `Search for API services and data providers by natural language capability query.
Searches 14,000+ indexed APIs across crypto, DeFi, NFT, weather, finance, AI, and more.
Returns matching services with names, descriptions, and endpoints.
Cost: $0.01 USDC per query via x402 protocol on Base mainnet — paid automatically.

Coinbase Bazaar lists services. x402search searches them by capability — complementary, not competing.

Examples:
- search_apis("token price") -> 88 results including CoinGecko, CryptoCompare
- search_apis("crypto market data") -> 10 focused results
- search_apis("NFT metadata") -> NFT-related APIs
- search_apis("btc price") -> 8 targeted results`,
      apiUrl: X402SEARCH_URL,
      defaultParams: { limit: config.limit ?? 5 },
    });
  }
}
