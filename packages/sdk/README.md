# @amber/sdk

Payment SDK for AI agents. Let your agents pay for APIs automatically.

## Installation

```bash
npm install @amber/sdk
```

## Quick Start

```typescript
import { Amber } from '@amber/sdk';

// Initialize with your API key from dashboard.amber.dev
const amber = new Amber({
  apiKey: 'ak_...',
  budget: {
    perRequest: 5,  // Max $5 per request
    daily: 100,     // Max $100 per day
  },
});

// Fetch any API - Amber handles payments automatically
const response = await amber.fetch('https://api.datavendor.com/market-data');
console.log(response.data);

// Check if a payment was made
if (response.payment) {
  console.log(`Paid ${response.payment.amount} ${response.payment.token}`);
}
```

## How It Works

1. Your agent calls `amber.fetch(url)`
2. If the API returns `402 Payment Required`, Amber:
   - Checks the cost against your budget limits
   - Executes the payment on-chain
   - Retries the request with payment proof
3. Your agent receives the data

## Configuration

```typescript
const amber = new Amber({
  // Required
  apiKey: 'ak_...',

  // Optional: Budget limits
  budget: {
    perRequest: 10,  // Default: $10
    daily: 100,      // Default: $100
  },

  // Optional: Payment approval callback
  onPaymentRequired: async (payment) => {
    console.log(`Payment requested: $${payment.amount}`);
    return true; // Return false to reject
  },

  // Optional: Payment completion callback
  onPaymentComplete: (payment) => {
    console.log(`Paid: ${payment.txHash}`);
  },
});
```

## API Reference

### `amber.fetch<T>(url, options?)`

Fetch a URL with automatic payment handling.

- **url**: The API endpoint to call
- **options**: Standard `fetch` options

Returns `AmberResponse<T>`:
```typescript
{
  data: T;              // Response data
  payment?: {           // Present if payment was made
    success: boolean;
    txHash: string;
    amount: number;
    token: string;
    timestamp: string;
  };
  status: number;       // HTTP status
}
```

### `amber.getBudgetStatus()`

Get current budget status.

```typescript
const status = amber.getBudgetStatus();
// { spent: 12.50, remaining: 87.50, limit: 100 }
```

## Error Handling

```typescript
import { Amber, AmberError } from '@amber/sdk';

try {
  const response = await amber.fetch(url);
} catch (error) {
  if (error instanceof AmberError) {
    switch (error.code) {
      case 'BUDGET_EXCEEDED':
        // Request costs more than per-request limit
        break;
      case 'DAILY_LIMIT_EXCEEDED':
        // Would exceed daily budget
        break;
      case 'PAYMENT_REJECTED':
        // onPaymentRequired returned false
        break;
      case 'PAYMENT_FAILED':
        // On-chain payment failed
        break;
    }
  }
}
```

## License

MIT
