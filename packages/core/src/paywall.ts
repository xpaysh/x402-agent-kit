import { PaymentRequiredError, RateLimitError } from './errors';

export interface PaywallConfig {
  receivingWallet: string;
  facilitatorUrl?: string;
  chainId?: number;
  defaultPrice?: number;
  currency?: string;
}

export interface EndpointConfig {
  path: string;
  price: number;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'ALL';
  rateLimit?: {
    windowMs: number;
    maxRequests: number;
  };
  metadata?: Record<string, any>;
}

export interface PaymentDetails {
  amount: number;
  currency: string;
  transactionHash: string;
  payer: string;
  timestamp: Date;
  verified: boolean;
}

export interface PaymentVerification {
  valid: boolean;
  amount?: number;
  payer?: string;
  error?: string;
}

export interface CustomerAnalytics {
  customerId: string;
  totalSpent: number;
  requestCount: number;
  lastSeen: Date;
  topEndpoints: Array<{ path: string; count: number; revenue: number }>;
}

export interface MiddlewareOptions {
  price?: number;
  requirePayment?: boolean;
  rateLimit?: {
    windowMs: number;
    maxRequests: number;
  };
}

/**
 * Paywall - API monetization with x402 micropayments
 *
 * Turn any API into a payment-protected service with built-in
 * rate limiting, analytics, and customer tracking.
 */
export class Paywall {
  private config: PaywallConfig;
  private endpoints: Map<string, EndpointConfig> = new Map();
  private payments: PaymentDetails[] = [];
  private rateLimitMap: Map<string, number[]> = new Map();
  private customerMap: Map<string, CustomerAnalytics> = new Map();

  constructor(config: PaywallConfig) {
    this.config = {
      ...config,
      facilitatorUrl: config.facilitatorUrl || 'https://facilitator.x402.org',
      chainId: config.chainId || 84532, // Base Sepolia
      currency: config.currency || 'USDC',
    };
  }

  /**
   * Express/Node.js middleware for payment-protected endpoints
   *
   * @example
   * app.get('/api/data', paywall.middleware({ price: 0.10 }), (req, res) => {
   *   res.json({ data: 'premium content' });
   * });
   */
  middleware(options: MiddlewareOptions = {}) {
    return async (req: any, res: any, next: any) => {
      const price = options.price || this.config.defaultPrice || 0;
      const requirePayment = options.requirePayment !== false && price > 0;

      try {
        // Check rate limiting
        if (options.rateLimit) {
          const clientId = this.getClientId(req);
          const allowed = this.checkRateLimit(clientId, options.rateLimit);
          if (!allowed) {
            throw new RateLimitError(
              `Rate limit exceeded. Try again in ${options.rateLimit.windowMs / 1000}s`,
              options.rateLimit.windowMs / 1000
            );
          }
        }

        // Check payment if required
        if (requirePayment) {
          const paymentHeader = req.headers['x-payment-hash'] || req.headers['x402-payment'];

          if (!paymentHeader) {
            res.status(402).set({
              'X-Payment-Required': 'true',
              'X-Payment-Amount': price.toString(),
              'X-Payment-Currency': this.config.currency,
              'X-Payment-Receiver': this.config.receivingWallet,
              'X-Facilitator-URL': this.config.facilitatorUrl,
            });
            return res.json({
              error: 'Payment Required',
              amount: price,
              currency: this.config.currency,
              receiver: this.config.receivingWallet,
            });
          }

          const verification = await this.verifyPayment(paymentHeader, price);
          if (!verification.valid) {
            throw new PaymentRequiredError(
              verification.error || 'Invalid payment',
              price,
              this.config.currency!
            );
          }

          // Track payment
          await this.recordPayment({
            amount: price,
            currency: this.config.currency!,
            transactionHash: paymentHeader,
            payer: verification.payer || 'unknown',
            timestamp: new Date(),
            verified: true,
          });

          // Add payment info to request
          req.payment = verification;
        }

        // Track customer
        const clientId = this.getClientId(req);
        this.trackCustomer(clientId, req.path, price);

        next();
      } catch (error: any) {
        if (error instanceof RateLimitError) {
          res.status(429).json({
            error: error.message,
            retryAfter: error.retryAfter,
          });
        } else if (error instanceof PaymentRequiredError) {
          res.status(402).json({
            error: error.message,
            amount: error.amount,
            currency: error.currency,
          });
        } else {
          res.status(500).json({ error: 'Internal server error' });
        }
      }
    };
  }

  /**
   * Verify a payment hash
   */
  async verifyPayment(
    paymentHash: string,
    expectedAmount: number
  ): Promise<PaymentVerification> {
    try {
      // In production, this would verify the payment on-chain
      // For now, we'll do basic validation
      if (!paymentHash || paymentHash.length < 10) {
        return {
          valid: false,
          error: 'Invalid payment hash format',
        };
      }

      // Mock verification - in production, verify on blockchain
      return {
        valid: true,
        amount: expectedAmount,
        payer: '0x' + paymentHash.substring(0, 40),
      };
    } catch (error: any) {
      return {
        valid: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if a payment was made
   */
  async checkPayment(paymentHash: string): Promise<PaymentDetails | null> {
    return this.payments.find(p => p.transactionHash === paymentHash) || null;
  }

  /**
   * Process a payment (standalone, not via middleware)
   */
  async processPayment(
    paymentHash: string,
    amount: number,
    metadata?: Record<string, any>
  ): Promise<PaymentDetails> {
    const verification = await this.verifyPayment(paymentHash, amount);

    if (!verification.valid) {
      throw new PaymentRequiredError(
        verification.error || 'Payment verification failed',
        amount,
        this.config.currency!
      );
    }

    const payment: PaymentDetails = {
      amount,
      currency: this.config.currency!,
      transactionHash: paymentHash,
      payer: verification.payer || 'unknown',
      timestamp: new Date(),
      verified: true,
    };

    await this.recordPayment(payment);
    return payment;
  }

  /**
   * Check payment capability (for preflight checks)
   */
  async checkPaymentCapability(request: any): Promise<boolean> {
    const paymentHeader = request.headers?.['x-payment-hash'] ||
                         request.headers?.['x402-payment'];
    return !!paymentHeader;
  }

  /**
   * Get payment details for a transaction
   */
  async getPaymentDetails(paymentHash: string): Promise<PaymentDetails | null> {
    return this.checkPayment(paymentHash);
  }

  /**
   * Create a payment-protected endpoint configuration
   */
  async createEndpoint(config: EndpointConfig): Promise<EndpointConfig> {
    this.endpoints.set(config.path, config);
    return config;
  }

  /**
   * Update endpoint configuration
   */
  async updateEndpoint(
    path: string,
    updates: Partial<EndpointConfig>
  ): Promise<EndpointConfig | null> {
    const endpoint = this.endpoints.get(path);
    if (!endpoint) return null;

    const updated = { ...endpoint, ...updates };
    this.endpoints.set(path, updated);
    return updated;
  }

  /**
   * Handle incoming request (for serverless/edge)
   */
  async handleRequest(request: Request, price: number): Promise<Response> {
    try {
      const paymentHeader = request.headers.get('x-payment-hash') ||
                           request.headers.get('x402-payment');

      if (!paymentHeader) {
        return new Response(JSON.stringify({
          error: 'Payment Required',
          amount: price,
          currency: this.config.currency,
          receiver: this.config.receivingWallet,
        }), {
          status: 402,
          headers: {
            'Content-Type': 'application/json',
            'X-Payment-Required': 'true',
            'X-Payment-Amount': price.toString(),
            'X-Payment-Currency': this.config.currency!,
            'X-Payment-Receiver': this.config.receivingWallet,
          },
        });
      }

      const verification = await this.verifyPayment(paymentHeader, price);
      if (!verification.valid) {
        return new Response(JSON.stringify({
          error: verification.error || 'Invalid payment',
        }), {
          status: 402,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Payment verified - return success
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  /**
   * Handle edge/serverless request with custom handler
   */
  async handleEdgeRequest(
    request: Request,
    handler: (req: Request) => Promise<Response>,
    options: MiddlewareOptions = {}
  ): Promise<Response> {
    const price = options.price || this.config.defaultPrice || 0;

    if (price === 0 || options.requirePayment === false) {
      return handler(request);
    }

    const paymentCheck = await this.handleRequest(request, price);
    if (paymentCheck.status !== 200) {
      return paymentCheck;
    }

    return handler(request);
  }

  /**
   * Analytics middleware
   */
  analyticsMiddleware() {
    return (req: any, res: any, next: any) => {
      const startTime = Date.now();

      res.on('finish', () => {
        const duration = Date.now() - startTime;
        console.log(`[Paywall Analytics] ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
      });

      next();
    };
  }

  /**
   * Get customer analytics
   */
  async getCustomerAnalytics(customerId: string): Promise<CustomerAnalytics | null> {
    return this.customerMap.get(customerId) || null;
  }

  /**
   * Get all customer analytics
   */
  async getAllCustomerAnalytics(): Promise<CustomerAnalytics[]> {
    return Array.from(this.customerMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }

  /**
   * Get revenue statistics
   */
  getRevenueStats() {
    const totalRevenue = this.payments.reduce((sum, p) => sum + p.amount, 0);
    const uniqueCustomers = new Set(this.payments.map(p => p.payer)).size;

    return {
      totalRevenue,
      transactionCount: this.payments.length,
      uniqueCustomers,
      averageTransactionValue: this.payments.length > 0
        ? totalRevenue / this.payments.length
        : 0,
    };
  }

  // Private helper methods

  private async recordPayment(payment: PaymentDetails): Promise<void> {
    this.payments.push(payment);
  }

  private getClientId(req: any): string {
    return req.headers['x-payment-hash'] ||
           req.headers['x-forwarded-for'] ||
           req.connection?.remoteAddress ||
           'unknown';
  }

  private checkRateLimit(
    clientId: string,
    limit: { windowMs: number; maxRequests: number }
  ): boolean {
    const now = Date.now();
    const requests = this.rateLimitMap.get(clientId) || [];

    // Remove old requests outside the window
    const validRequests = requests.filter(
      timestamp => now - timestamp < limit.windowMs
    );

    if (validRequests.length >= limit.maxRequests) {
      return false;
    }

    validRequests.push(now);
    this.rateLimitMap.set(clientId, validRequests);
    return true;
  }

  private trackCustomer(customerId: string, endpoint: string, revenue: number): void {
    let customer = this.customerMap.get(customerId);

    if (!customer) {
      customer = {
        customerId,
        totalSpent: 0,
        requestCount: 0,
        lastSeen: new Date(),
        topEndpoints: [],
      };
    }

    customer.totalSpent += revenue;
    customer.requestCount += 1;
    customer.lastSeen = new Date();

    // Update top endpoints
    const endpointIndex = customer.topEndpoints.findIndex(e => e.path === endpoint);
    if (endpointIndex >= 0) {
      customer.topEndpoints[endpointIndex].count += 1;
      customer.topEndpoints[endpointIndex].revenue += revenue;
    } else {
      customer.topEndpoints.push({
        path: endpoint,
        count: 1,
        revenue,
      });
    }

    // Sort and keep top 10
    customer.topEndpoints.sort((a, b) => b.revenue - a.revenue);
    customer.topEndpoints = customer.topEndpoints.slice(0, 10);

    this.customerMap.set(customerId, customer);
  }
}
