# Amber

**Payment infrastructure for AI agents.**

---

## The Problem

AI agents are getting smarter. They can research, analyze, and make decisions. But they can't pay for anything.

The best data — market feeds, proprietary datasets, premium APIs — sits behind paywalls. When an agent hits a paywall, it stops. A human has to step in, pull out a credit card, and complete the transaction.

This breaks the entire point of autonomous agents.

## The Solution

Amber gives agents their own wallets.

You set a budget and spending rules. The agent decides when data is worth the cost, pays for it, and keeps working — all without human intervention.

**How it works:**
1. Agent encounters a paid API
2. Agent evaluates if the data is worth the price
3. If it's within policy → agent pays automatically
4. If it exceeds limits → agent asks for approval
5. Transaction settles on-chain in under a second

## Who It's For

- **AI agent developers** building autonomous systems that need to access paid services
- **Data providers** who want to monetize APIs with pay-per-call pricing
- **Enterprises** deploying agents that need controlled, auditable spending

## Use Cases

| Use Case | Example |
|----------|---------|
| **Research agents** | Agent pays for premium data feeds to compile market reports |
| **Trading bots** | Bot purchases real-time signals before executing trades |
| **Customer support** | Agent buys user context from third-party enrichment APIs |
| **Content generation** | Agent pays for licensed images, fonts, or reference materials |

## Key Features

- **Programmable budgets** — Set per-request limits, daily caps, approved vendors
- **Policy enforcement** — Agent operates within bounds you define
- **Full transparency** — Every decision logged: cost evaluated, policy checked, transaction signed
- **Fast settlement** — Transactions finalize on Base L2 in under a second
- **No human bottleneck** — Agents pay autonomously when within policy

## Project Structure

```
amber/
├── app/                 # Next.js dashboard (where users manage budgets)
├── packages/
│   └── sdk/             # @amber/sdk - npm package for developers
└── ...
```

## For Agent Developers

Install the SDK and let your agents pay for APIs:

```bash
npm install @amber/sdk
```

```typescript
import { Amber } from '@amber/sdk';

const amber = new Amber({
  apiKey: 'ak_...',  // Get from dashboard
  budget: { perRequest: 5, daily: 100 }
});

// Your agent can now pay for any API automatically
const data = await amber.fetch('https://api.datavendor.com/market-data');
```

See [packages/sdk/README.md](./packages/sdk/README.md) for full documentation.

## Running the Dashboard

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your NEXT_PUBLIC_PRIVY_APP_ID and SUPABASE credentials

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the demo.

## Stack

- **SDK**: TypeScript, zero dependencies
- **Dashboard**: Next.js, Tailwind CSS, shadcn/ui
- **Auth**: Privy (wallet + social login)
- **Database**: Supabase (PostgreSQL)
- **Blockchain**: Base L2 (for fast, cheap settlement)

---

Built for a world where agents do the work and humans set the rules.
