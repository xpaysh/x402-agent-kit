import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { X402AxiosConfig, x402Axios } from 'x402-axios';
import { AgentPaymentConfig, ApiCallOptions, AgentApiResponse, AgentSpendingLimits } from './types';

export class X402AgentClient {
  private client: AxiosInstance;
  private spendingLimits: AgentSpendingLimits;
  private dailySpending = 0;
  private totalSpending = 0;
  private lastResetDate = new Date().toDateString();

  constructor(config: AgentPaymentConfig) {
    const x402Config: X402AxiosConfig = {
      privateKey: config.privateKey,
      facilitatorUrl: config.facilitatorUrl || 'https://facilitator.x402.org',
      chainId: config.chainId || 84532, // Base Sepolia
    };

    this.client = x402Axios(x402Config);
    this.spendingLimits = config.spendingLimits || {};
    
    // Set default timeouts and retries
    this.client.defaults.timeout = config.timeout || 30000;
    this.client.defaults.retry = config.retryAttempts || 3;
  }

  async makePayedCall<T = any>(options: ApiCallOptions): Promise<AgentApiResponse<T>> {
    this.checkAndResetDailyLimits();
    
    const requestConfig: AxiosRequestConfig = {
      method: options.method || 'GET',
      url: options.url,
      headers: options.headers,
      data: options.data,
      timeout: options.timeout,
    };

    try {
      const response = await this.client.request(requestConfig);
      
      // Extract payment information from response headers
      const cost = parseFloat(response.headers['x-payment-amount'] || '0');
      const currency = response.headers['x-payment-currency'] || 'USDC';
      const paymentHash = response.headers['x-payment-hash'] || '';

      // Update spending tracking
      this.updateSpending(cost);

      return {
        data: response.data,
        cost,
        currency,
        paymentHash,
        cached: response.headers['x-from-cache'] === 'true'
      };
    } catch (error: any) {
      if (error.response?.status === 402) {
        const paymentAmount = parseFloat(error.response.headers['x-payment-amount'] || '0');
        this.checkSpendingLimits(paymentAmount);
      }
      throw new Error(`Payment failed: ${error.message}`);
    }
  }

  private checkAndResetDailyLimits(): void {
    const today = new Date().toDateString();
    if (this.lastResetDate !== today) {
      this.dailySpending = 0;
      this.lastResetDate = today;
    }
  }

  private checkSpendingLimits(amount: number): void {
    if (this.spendingLimits.perCallLimit && amount > this.spendingLimits.perCallLimit) {
      throw new Error(`Payment amount $${amount} exceeds per-call limit of $${this.spendingLimits.perCallLimit}`);
    }

    if (this.spendingLimits.dailyLimit && (this.dailySpending + amount) > this.spendingLimits.dailyLimit) {
      throw new Error(`Payment would exceed daily spending limit of $${this.spendingLimits.dailyLimit}`);
    }

    if (this.spendingLimits.totalLimit && (this.totalSpending + amount) > this.spendingLimits.totalLimit) {
      throw new Error(`Payment would exceed total spending limit of $${this.spendingLimits.totalLimit}`);
    }
  }

  private updateSpending(amount: number): void {
    this.dailySpending += amount;
    this.totalSpending += amount;
  }

  getSpendingStats() {
    return {
      dailySpending: this.dailySpending,
      totalSpending: this.totalSpending,
      limits: this.spendingLimits,
      lastResetDate: this.lastResetDate
    };
  }

  resetTotalSpending(): void {
    this.totalSpending = 0;
  }
}