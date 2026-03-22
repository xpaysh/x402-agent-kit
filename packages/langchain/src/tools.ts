import { Tool } from '@langchain/core/tools';
import { z } from 'zod';
import { X402AgentClient, AgentPaymentConfig } from '@xpaysh/agent-kit-core';

export interface X402ToolConfig extends AgentPaymentConfig {
  toolName: string;
  toolDescription: string;
  apiUrl: string;
  defaultParams?: Record<string, any>;
}

const PaymentCallSchema = z.object({
  params: z.record(z.any()).optional().describe('Parameters to send with the API call'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional().describe('HTTP method (default: GET)'),
  headers: z.record(z.string()).optional().describe('Additional headers to send'),
});

export class X402Tool extends Tool {
  name: string;
  description: string;
  schema = PaymentCallSchema;
  
  private client: X402AgentClient;
  private apiUrl: string;
  private defaultParams: Record<string, any>;

  constructor(config: X402ToolConfig) {
    super();
    this.name = config.toolName;
    this.description = config.toolDescription;
    this.apiUrl = config.apiUrl;
    this.defaultParams = config.defaultParams || {};
    this.client = new X402AgentClient(config);
  }

  async _call(input: z.infer<typeof PaymentCallSchema>): Promise<string> {
    try {
      const { params = {}, method = 'GET', headers = {} } = input;
      
      // Merge default params with provided params
      const finalParams = { ...this.defaultParams, ...params };
      
      const response = await this.client.makePayedCall({
        url: this.apiUrl,
        method,
        headers,
        data: method !== 'GET' ? finalParams : undefined,
        timeout: 30000,
      });

      // Add payment metadata to response
      const result = {
        data: response.data,
        payment: {
          cost: response.cost,
          currency: response.currency,
          hash: response.paymentHash,
          cached: response.cached
        }
      };

      return JSON.stringify(result, null, 2);
    } catch (error: any) {
      return `Error: ${error.message}`;
    }
  }

  getSpendingStats() {
    return this.client.getSpendingStats();
  }
}

// Pre-built tools for common APIs
export class WeatherTool extends X402Tool {
  constructor(config: Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'>) {
    super({
      ...config,
      toolName: 'weather_api',
      toolDescription: 'Get current weather data for any location. Requires payment of $0.01 per request.',
      apiUrl: 'http://localhost:3001/api/weather',
      defaultParams: { units: 'metric' }
    });
  }
}

export class CryptoPriceTool extends X402Tool {
  constructor(config: Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'>) {
    super({
      ...config,
      toolName: 'crypto_price',
      toolDescription: 'Get real-time cryptocurrency prices. Requires payment of $0.005 per request.',
      apiUrl: 'http://localhost:3001/api/crypto',
    });
  }
}

export class NewsApiTool extends X402Tool {
  constructor(config: Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'>) {
    super({
      ...config,
      toolName: 'news_api',
      toolDescription: 'Get latest news articles by topic or keyword. Requires payment of $0.02 per request.',
      apiUrl: 'http://localhost:3001/api/news',
    });
  }
}

export class DataAnalysisTool extends X402Tool {
  constructor(config: Omit<X402ToolConfig, 'toolName' | 'toolDescription' | 'apiUrl'>) {
    super({
      ...config,
      toolName: 'data_analysis',
      toolDescription: 'Perform advanced data analysis on provided datasets. Requires payment of $0.05 per request.',
      apiUrl: 'http://localhost:3001/api/analyze',
    });
  }
}

export { X402SearchTool } from './tools/x402search';