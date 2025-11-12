/**
 * Custom error classes for xPay Agent Kit
 */

export class SpendingLimitError extends Error {
  constructor(message: string, public limit: number, public attempted: number) {
    super(message);
    this.name = 'SpendingLimitError';
    Object.setPrototypeOf(this, SpendingLimitError.prototype);
  }
}

export class InsufficientFundsError extends Error {
  constructor(message: string, public required: number, public available: number) {
    super(message);
    this.name = 'InsufficientFundsError';
    Object.setPrototypeOf(this, InsufficientFundsError.prototype);
  }
}

export class AgentNotFoundError extends Error {
  constructor(message: string, public agentId: string) {
    super(message);
    this.name = 'AgentNotFoundError';
    Object.setPrototypeOf(this, AgentNotFoundError.prototype);
  }
}

export class PaymentRequiredError extends Error {
  constructor(message: string, public amount: number, public currency: string = 'USDC') {
    super(message);
    this.name = 'PaymentRequiredError';
    Object.setPrototypeOf(this, PaymentRequiredError.prototype);
  }
}

export class RateLimitError extends Error {
  constructor(message: string, public retryAfter?: number) {
    super(message);
    this.name = 'RateLimitError';
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}
