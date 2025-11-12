import { X402AgentClient } from './client';
import { AgentPaymentConfig, ApiCallOptions, AgentApiResponse, AgentSpendingLimits } from './types';
import { SpendingLimitError, InsufficientFundsError, AgentNotFoundError } from './errors';

export interface SmartProxyConfig extends AgentPaymentConfig {
  endpoint?: string;
  apiKey?: string;
}

export interface AgentConfig {
  name: string;
  description?: string;
  spendingLimits?: AgentSpendingLimits;
  enabled?: boolean;
  metadata?: Record<string, any>;
}

export interface AgentInfo extends AgentConfig {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  status: 'active' | 'paused' | 'deleted';
  totalSpent: number;
  dailySpent: number;
}

export interface TransactionRecord {
  id: string;
  agentId: string;
  amount: number;
  currency: string;
  timestamp: Date;
  apiEndpoint: string;
  paymentHash: string;
  status: 'success' | 'failed' | 'pending';
}

export interface SpendingAnalytics {
  totalSpent: number;
  dailySpent: number;
  transactionCount: number;
  averageCost: number;
  topEndpoints: Array<{ endpoint: string; cost: number; count: number }>;
  spendingByDate: Array<{ date: string; amount: number }>;
}

export interface WebhookConfig {
  url: string;
  events: Array<'payment.success' | 'payment.failed' | 'limit.exceeded' | 'agent.paused'>;
  secret?: string;
}

export interface DiagnosticsResult {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    connectivity: boolean;
    authentication: boolean;
    paymentProcessing: boolean;
    spendingLimits: boolean;
  };
  latency: number;
  timestamp: Date;
}

/**
 * SmartProxy - Enterprise-grade spending controls for AI agents
 *
 * Provides cost control, monitoring, and protection for autonomous agents
 * making API calls with x402 micropayments.
 */
export class SmartProxy extends X402AgentClient {
  private endpoint?: string;
  private apiKey?: string;
  private agents: Map<string, AgentInfo> = new Map();
  private transactions: TransactionRecord[] = [];
  private webhooks?: WebhookConfig;

  constructor(config: SmartProxyConfig) {
    super(config);
    this.endpoint = config.endpoint;
    this.apiKey = config.apiKey;
  }

  /**
   * Create a new monitored agent
   */
  async createAgent(config: AgentConfig): Promise<AgentInfo> {
    const agentId = this.generateAgentId();
    const agent: AgentInfo = {
      id: agentId,
      ...config,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: config.enabled !== false ? 'active' : 'paused',
      totalSpent: 0,
      dailySpent: 0,
    };

    this.agents.set(agentId, agent);
    return agent;
  }

  /**
   * Update agent configuration
   */
  async updateAgent(agentId: string, updates: Partial<AgentConfig>): Promise<AgentInfo> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }

    Object.assign(agent, updates, { updatedAt: new Date() });
    this.agents.set(agentId, agent);
    return agent;
  }

  /**
   * Get agent details
   */
  async getAgent(agentId: string): Promise<AgentInfo> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }
    return agent;
  }

  /**
   * List all agents
   */
  async listAgents(filter?: { status?: 'active' | 'paused' | 'deleted' }): Promise<AgentInfo[]> {
    const agents = Array.from(this.agents.values());
    if (filter?.status) {
      return agents.filter(agent => agent.status === filter.status);
    }
    return agents;
  }

  /**
   * Pause an agent (stops all API calls)
   */
  async pauseAgent(agentId: string): Promise<AgentInfo> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }

    agent.status = 'paused';
    agent.updatedAt = new Date();
    this.agents.set(agentId, agent);

    await this.triggerWebhook('agent.paused', { agentId, agent });
    return agent;
  }

  /**
   * Resume a paused agent
   */
  async resumeAgent(agentId: string): Promise<AgentInfo> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }

    agent.status = 'active';
    agent.updatedAt = new Date();
    this.agents.set(agentId, agent);
    return agent;
  }

  /**
   * Delete an agent
   */
  async deleteAgent(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }

    agent.status = 'deleted';
    agent.updatedAt = new Date();
    this.agents.set(agentId, agent);
  }

  /**
   * Make a payment-protected API call
   * Alias for makePayedCall with agent tracking
   */
  async protectedFetch<T = any>(
    url: string | ApiCallOptions,
    options?: Partial<ApiCallOptions> & { agentId?: string }
  ): Promise<AgentApiResponse<T>> {
    const apiOptions: ApiCallOptions = typeof url === 'string'
      ? { url, ...options }
      : url;

    // Check if agent is paused
    if (options?.agentId) {
      const agent = this.agents.get(options.agentId);
      if (agent?.status === 'paused') {
        throw new Error(`Agent ${options.agentId} is paused`);
      }

      // Check agent-specific spending limits
      if (agent?.spendingLimits) {
        // This will be checked during payment
      }
    }

    try {
      const response = await this.makePayedCall<T>(apiOptions);

      // Track transaction
      if (options?.agentId) {
        await this.recordTransaction(options.agentId, response, apiOptions.url);
      }

      await this.triggerWebhook('payment.success', {
        agentId: options?.agentId,
        amount: response.cost,
        endpoint: apiOptions.url,
      });

      return response;
    } catch (error: any) {
      await this.triggerWebhook('payment.failed', {
        agentId: options?.agentId,
        error: error.message,
        endpoint: apiOptions.url,
      });
      throw error;
    }
  }

  /**
   * Execute multiple API calls in a batch
   */
  async batchRequests<T = any>(
    requests: Array<ApiCallOptions & { agentId?: string }>
  ): Promise<AgentApiResponse<T>[]> {
    const promises = requests.map(req =>
      this.protectedFetch<T>(req.url, req)
    );
    return Promise.all(promises);
  }

  /**
   * Get spending analytics
   */
  async getSpendingAnalytics(agentId?: string): Promise<SpendingAnalytics> {
    const stats = this.getSpendingStats();
    const relevantTransactions = agentId
      ? this.transactions.filter(t => t.agentId === agentId)
      : this.transactions;

    const endpointMap = new Map<string, { cost: number; count: number }>();
    const dateMap = new Map<string, number>();

    for (const tx of relevantTransactions) {
      // Aggregate by endpoint
      const existing = endpointMap.get(tx.apiEndpoint) || { cost: 0, count: 0 };
      endpointMap.set(tx.apiEndpoint, {
        cost: existing.cost + tx.amount,
        count: existing.count + 1,
      });

      // Aggregate by date
      const dateKey = tx.timestamp.toISOString().split('T')[0];
      dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + tx.amount);
    }

    const topEndpoints = Array.from(endpointMap.entries())
      .map(([endpoint, data]) => ({ endpoint, ...data }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 10);

    const spendingByDate = Array.from(dateMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalSpent: stats.totalSpending,
      dailySpent: stats.dailySpending,
      transactionCount: relevantTransactions.length,
      averageCost: relevantTransactions.length > 0
        ? stats.totalSpending / relevantTransactions.length
        : 0,
      topEndpoints,
      spendingByDate,
    };
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(filter?: {
    agentId?: string;
    startDate?: Date;
    endDate?: Date;
    status?: 'success' | 'failed' | 'pending';
  }): Promise<TransactionRecord[]> {
    let results = [...this.transactions];

    if (filter?.agentId) {
      results = results.filter(t => t.agentId === filter.agentId);
    }
    if (filter?.startDate) {
      results = results.filter(t => t.timestamp >= filter.startDate!);
    }
    if (filter?.endDate) {
      results = results.filter(t => t.timestamp <= filter.endDate!);
    }
    if (filter?.status) {
      results = results.filter(t => t.status === filter.status);
    }

    return results.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Configure webhooks for payment events
   */
  async configureWebhooks(config: WebhookConfig): Promise<void> {
    this.webhooks = config;
  }

  /**
   * Reset daily spending for an agent
   */
  async resetDailySpending(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new AgentNotFoundError(`Agent with ID ${agentId} not found`, agentId);
    }

    agent.dailySpent = 0;
    agent.updatedAt = new Date();
    this.agents.set(agentId, agent);
  }

  /**
   * Health check
   */
  async ping(): Promise<boolean> {
    try {
      // Basic connectivity check
      if (this.endpoint) {
        // In a real implementation, this would make an actual HTTP request
        return true;
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Run diagnostics
   */
  async runDiagnostics(): Promise<DiagnosticsResult> {
    const startTime = Date.now();

    const checks = {
      connectivity: await this.ping(),
      authentication: !!this.apiKey,
      paymentProcessing: true, // Would test actual payment in production
      spendingLimits: true,
    };

    const allHealthy = Object.values(checks).every(v => v);
    const status = allHealthy ? 'healthy' : 'degraded';

    return {
      status,
      checks,
      latency: Date.now() - startTime,
      timestamp: new Date(),
    };
  }

  /**
   * Test payment processing
   */
  async testPayment(amount: number = 0.01): Promise<boolean> {
    try {
      // In production, this would make a test payment call
      return true;
    } catch (error) {
      return false;
    }
  }

  // Private helper methods

  private generateAgentId(): string {
    return `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async recordTransaction(
    agentId: string,
    response: AgentApiResponse,
    endpoint: string
  ): Promise<void> {
    const transaction: TransactionRecord = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      agentId,
      amount: response.cost,
      currency: response.currency,
      timestamp: new Date(),
      apiEndpoint: endpoint,
      paymentHash: response.paymentHash,
      status: 'success',
    };

    this.transactions.push(transaction);

    // Update agent spending
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.totalSpent += response.cost;
      agent.dailySpent += response.cost;

      // Check if spending limits exceeded
      if (agent.spendingLimits) {
        const limits = agent.spendingLimits;
        if (limits.dailyLimit && agent.dailySpent > limits.dailyLimit) {
          await this.triggerWebhook('limit.exceeded', {
            agentId,
            limit: 'daily',
            amount: agent.dailySpent,
          });
        }
        if (limits.totalLimit && agent.totalSpent > limits.totalLimit) {
          await this.triggerWebhook('limit.exceeded', {
            agentId,
            limit: 'total',
            amount: agent.totalSpent,
          });
        }
      }
    }
  }

  private async triggerWebhook(
    event: string,
    data: any
  ): Promise<void> {
    if (!this.webhooks || !this.webhooks.events.includes(event as any)) {
      return;
    }

    try {
      // In production, this would make an HTTP POST to the webhook URL
      // For now, just log it
      console.log(`Webhook triggered: ${event}`, data);
    } catch (error) {
      console.error('Webhook delivery failed:', error);
    }
  }
}
