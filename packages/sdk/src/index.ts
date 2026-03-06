/**
 * Amber SDK - Payment infrastructure for AI agents
 *
 * @example
 * ```typescript
 * import { Amber } from '@amber/sdk';
 *
 * const amber = new Amber({ apiKey: 'ak_...' });
 *
 * // Fetch with automatic payment handling
 * const data = await amber.fetch('https://api.example.com/data');
 * ```
 */

export interface AmberConfig {
  /** Your Amber API key (get it from dashboard.amber.dev) */
  apiKey: string;
  /** Budget limits for this agent */
  budget?: {
    /** Maximum spend per request in USD */
    perRequest?: number;
    /** Maximum daily spend in USD */
    daily?: number;
  };
  /** Amber API base URL (defaults to production) */
  baseUrl?: string;
  /** Called before each payment for approval */
  onPaymentRequired?: (payment: PaymentRequest) => Promise<boolean>;
  /** Called after each successful payment */
  onPaymentComplete?: (payment: PaymentResult) => void;
}

export interface PaymentRequest {
  /** API endpoint requiring payment */
  url: string;
  /** Cost in USD */
  amount: number;
  /** Token type (e.g., "USDC") */
  token: string;
  /** Recipient wallet address */
  recipient: string;
}

export interface PaymentResult {
  /** Whether payment succeeded */
  success: boolean;
  /** Transaction hash on-chain */
  txHash?: string;
  /** Amount paid */
  amount: number;
  /** Token used */
  token: string;
  /** Timestamp of payment */
  timestamp: string;
}

export interface AmberResponse<T = unknown> {
  /** Response data from the API */
  data: T;
  /** Payment details if a payment was made */
  payment?: PaymentResult;
  /** HTTP status code */
  status: number;
}

export class Amber {
  private config: Required<Omit<AmberConfig, 'onPaymentRequired' | 'onPaymentComplete'>> &
    Pick<AmberConfig, 'onPaymentRequired' | 'onPaymentComplete'>;
  private dailySpend: number = 0;
  private lastResetDate: string = new Date().toDateString();

  constructor(config: AmberConfig) {
    if (!config.apiKey) {
      throw new Error('Amber: apiKey is required');
    }

    this.config = {
      apiKey: config.apiKey,
      budget: {
        perRequest: config.budget?.perRequest ?? 10,
        daily: config.budget?.daily ?? 100,
      },
      baseUrl: config.baseUrl ?? 'https://api.amber.dev',
      onPaymentRequired: config.onPaymentRequired,
      onPaymentComplete: config.onPaymentComplete,
    };
  }

  /**
   * Fetch a URL with automatic payment handling.
   * If the API returns 402 Payment Required, Amber handles the payment.
   */
  async fetch<T = unknown>(
    url: string,
    options?: RequestInit
  ): Promise<AmberResponse<T>> {
    // Reset daily spend at midnight
    const today = new Date().toDateString();
    if (today !== this.lastResetDate) {
      this.dailySpend = 0;
      this.lastResetDate = today;
    }

    // Make initial request
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options?.headers,
        'X-Amber-Agent': 'true',
        'X-Amber-Key': this.config.apiKey,
      },
    });

    // If not 402, return response directly
    if (response.status !== 402) {
      const data = await response.json();
      return { data, status: response.status };
    }

    // Parse payment requirements from 402 response
    const paymentRequest = this.parsePaymentRequired(response, url);

    // Check budget limits
    if (paymentRequest.amount > this.config.budget.perRequest) {
      throw new AmberError(
        `Payment of $${paymentRequest.amount} exceeds per-request limit of $${this.config.budget.perRequest}`,
        'BUDGET_EXCEEDED'
      );
    }

    if (this.dailySpend + paymentRequest.amount > this.config.budget.daily) {
      throw new AmberError(
        `Payment would exceed daily budget. Spent: $${this.dailySpend}, Limit: $${this.config.budget.daily}`,
        'DAILY_LIMIT_EXCEEDED'
      );
    }

    // Request approval if callback provided
    if (this.config.onPaymentRequired) {
      const approved = await this.config.onPaymentRequired(paymentRequest);
      if (!approved) {
        throw new AmberError('Payment rejected by approval callback', 'PAYMENT_REJECTED');
      }
    }

    // Execute payment
    const paymentResult = await this.executePayment(paymentRequest);

    // Update daily spend
    this.dailySpend += paymentRequest.amount;

    // Notify payment complete
    if (this.config.onPaymentComplete) {
      this.config.onPaymentComplete(paymentResult);
    }

    // Retry the original request with payment proof
    const retryResponse = await fetch(url, {
      ...options,
      headers: {
        ...options?.headers,
        'X-Amber-Agent': 'true',
        'X-Amber-Key': this.config.apiKey,
        'X-Amber-Payment': paymentResult.txHash ?? '',
      },
    });

    const data = await retryResponse.json();

    return {
      data,
      payment: paymentResult,
      status: retryResponse.status,
    };
  }

  /**
   * Get current budget status
   */
  getBudgetStatus(): { spent: number; remaining: number; limit: number } {
    return {
      spent: this.dailySpend,
      remaining: this.config.budget.daily - this.dailySpend,
      limit: this.config.budget.daily,
    };
  }

  /**
   * Reset daily spend counter (for testing)
   */
  resetDailySpend(): void {
    this.dailySpend = 0;
  }

  private parsePaymentRequired(response: Response, url: string): PaymentRequest {
    const amount = parseFloat(response.headers.get('X-Amber-Price') ?? '0');
    const token = response.headers.get('X-Amber-Token') ?? 'USDC';
    const recipient = response.headers.get('X-Amber-Recipient') ?? '';

    if (!amount || !recipient) {
      throw new AmberError(
        'Invalid 402 response: missing payment headers',
        'INVALID_PAYMENT_REQUEST'
      );
    }

    return { url, amount, token, recipient };
  }

  private async executePayment(request: PaymentRequest): Promise<PaymentResult> {
    const response = await fetch(`${this.config.baseUrl}/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        amount: request.amount,
        token: request.token,
        recipient: request.recipient,
        memo: request.url,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new AmberError(
        error.message ?? 'Payment failed',
        'PAYMENT_FAILED'
      );
    }

    const result = await response.json();

    return {
      success: true,
      txHash: result.txHash,
      amount: request.amount,
      token: request.token,
      timestamp: new Date().toISOString(),
    };
  }
}

export class AmberError extends Error {
  code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = 'AmberError';
    this.code = code;
  }
}

// Convenience function for quick setup
export function createAmber(config: AmberConfig): Amber {
  return new Amber(config);
}

// Export types
export type { AmberConfig, PaymentRequest, PaymentResult, AmberResponse };
