export interface X402PaymentRequest {
  amount: string;
  currency: string;
  payTo: string;
  chainId?: number;
  description?: string;
}

export interface X402PaymentResponse {
  transactionHash: string;
  amount: string;
  currency: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface AgentSpendingLimits {
  dailyLimit?: number;
  perCallLimit?: number;
  totalLimit?: number;
  currency?: string;
}

export interface AgentPaymentConfig {
  privateKey: string;
  facilitatorUrl?: string;
  chainId?: number;
  spendingLimits?: AgentSpendingLimits;
  retryAttempts?: number;
  timeout?: number;
}

export interface PaymentResult {
  success: boolean;
  payment?: X402PaymentResponse;
  error?: string;
  retryable?: boolean;
}

export interface ApiCallOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  data?: any;
  timeout?: number;
  maxRetries?: number;
}

export interface AgentApiResponse<T = any> {
  data: T;
  cost: number;
  currency: string;
  paymentHash: string;
  cached?: boolean;
}