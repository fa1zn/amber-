import { NextRequest, NextResponse } from "next/server";
import { getAgentDecision } from "@/lib/agent";
import { getAPIs, getPaymentRequirements, getDataResponse } from "@/lib/x402";
import { sendTransaction } from "@/lib/privy";
import { store } from "@/lib/store";
import {
  insertTransaction,
  insertAgentRun,
  updateBudget,
  getBudgetByWallet,
  incrementBudgetSpent,
} from "@/lib/supabase";

// Check if Supabase is configured
const isSupabaseConfigured = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

interface Step {
  type:
    | "user_query"
    | "agent_thinking"
    | "api_discovery"
    | "policy_check"
    | "payment"
    | "data_received"
    | "agent_response"
    | "blocked";
  content: unknown;
  timestamp: string;
}

interface AgentRequest {
  query: string;
}

function now(): string {
  return new Date().toISOString();
}

export async function POST(request: NextRequest) {
  const steps: Step[] = [];

  try {
    // 1. Parse the query
    const body: AgentRequest = await request.json();
    const { query } = body;

    if (!query || typeof query !== "string") {
      return NextResponse.json(
        { success: false, error: "Missing or invalid query" },
        { status: 400 }
      );
    }

    // 2. User query step
    steps.push({
      type: "user_query",
      content: { query },
      timestamp: now(),
    });

    // 3. Get available APIs
    const availableApis = getAPIs();

    // 4. Get agent decision
    const budget = {
      spent: store.totalSpent,
      dailyLimit: store.dailyLimit,
      perRequestLimit: store.perRequestLimit,
    };

    const decision = await getAgentDecision(query, availableApis, budget);

    // 5. Agent thinking step
    steps.push({
      type: "agent_thinking",
      content: {
        reasoning: decision.reasoning,
        action: decision.action,
        api: decision.api,
        cost: decision.cost,
        message: decision.message,
      },
      timestamp: now(),
    });

    // 6. Handle decline
    if (decision.action === "decline") {
      return NextResponse.json({ success: true, steps });
    }

    // 7. Handle ask_human
    if (decision.action === "ask_human") {
      steps.push({
        type: "blocked",
        content: {
          reason: "Requires human approval",
          message: decision.message,
          cost: decision.cost,
          limit: store.perRequestLimit,
        },
        timestamp: now(),
      });
      return NextResponse.json({ success: true, steps });
    }

    // 8. Handle pay
    if (decision.action === "pay" && decision.api && decision.cost !== null) {
      // 8a. Get payment requirements
      const paymentReqs = getPaymentRequirements(decision.api);
      if (!paymentReqs) {
        steps.push({
          type: "blocked",
          content: { reason: "API not found", api: decision.api },
          timestamp: now(),
        });
        return NextResponse.json({ success: true, steps });
      }

      // 8b. API discovery step
      steps.push({
        type: "api_discovery",
        content: paymentReqs.paymentRequired,
        timestamp: now(),
      });

      // 8c. Local budget checks
      const cost = decision.cost;
      const remaining = store.dailyLimit - store.totalSpent;

      const perRequestPassed = cost <= store.perRequestLimit;
      const dailyBudgetPassed = cost <= remaining;

      // Check if recipient is in allowlist (our three allowed addresses)
      const allowedRecipients = [
        "0x1111111111111111111111111111111111111111",
        "0x2222222222222222222222222222222222222222",
        "0x3333333333333333333333333333333333333333",
      ];
      const allowlistPassed = allowedRecipients.includes(
        paymentReqs.paymentRequired.recipient.toLowerCase()
      );

      const allChecksPassed = perRequestPassed && dailyBudgetPassed && allowlistPassed;

      // 8d. Policy check step
      steps.push({
        type: "policy_check",
        content: {
          passed: allChecksPassed,
          perRequestCheck: {
            limit: store.perRequestLimit,
            cost: cost,
            passed: perRequestPassed,
          },
          dailyBudgetCheck: {
            limit: store.dailyLimit,
            spent: store.totalSpent,
            remaining: remaining,
            cost: cost,
            passed: dailyBudgetPassed,
          },
          allowlistCheck: {
            recipient: paymentReqs.paymentRequired.recipient,
            allowed: allowlistPassed,
          },
        },
        timestamp: now(),
      });

      // 8e. If checks fail
      if (!allChecksPassed) {
        const reasons: string[] = [];
        if (!perRequestPassed) {
          reasons.push(
            `Cost $${cost} exceeds per-request limit $${store.perRequestLimit}`
          );
        }
        if (!dailyBudgetPassed) {
          reasons.push(
            `Cost $${cost} exceeds remaining daily budget $${remaining}`
          );
        }
        if (!allowlistPassed) {
          reasons.push(
            `Recipient ${paymentReqs.paymentRequired.recipient} not in allowlist`
          );
        }

        steps.push({
          type: "blocked",
          content: {
            reason: "Policy violation",
            details: reasons,
          },
          timestamp: now(),
        });
        return NextResponse.json({ success: true, steps });
      }

      // 8f. Attempt the Privy transaction
      let transactionSimulated = false;
      let transactionHash: string | null = null;

      if (store.wallet) {
        try {
          const txResult = await sendTransaction(
            store.wallet.id,
            paymentReqs.paymentRequired.recipient,
            paymentReqs.paymentRequired.amountRaw
          );
          transactionHash = txResult.hash;
          console.log("[agent] Transaction sent:", transactionHash);
        } catch (txError) {
          console.log(
            "[agent] Transaction failed (likely no testnet funds), simulating:",
            txError instanceof Error ? txError.message : txError
          );
          transactionSimulated = true;
        }
      } else {
        console.log("[agent] No wallet configured, simulating transaction");
        transactionSimulated = true;
      }

      // 8g. Payment step (real or simulated)
      steps.push({
        type: "payment",
        content: {
          success: true,
          amount: cost,
          asset: "USDC",
          recipient: paymentReqs.paymentRequired.recipient,
          note: "Signed via Privy TEE on Base Sepolia",
          simulated: transactionSimulated,
          transactionHash: transactionHash,
        },
        timestamp: now(),
      });

      // Update in-memory store
      store.totalSpent += cost;
      store.transactions.push({
        timestamp: now(),
        api: decision.api,
        amount: cost,
        status: transactionSimulated ? "simulated" : "confirmed",
      });

      // Persist transaction to Supabase
      if (isSupabaseConfigured) {
        const walletAddress = store.wallet?.address ?? "0xDEMO";
        await insertTransaction({
          wallet_address: walletAddress,
          api_endpoint: decision.api,
          amount: cost,
          token: "USDC",
          tx_hash: transactionHash,
          status: transactionSimulated ? "simulated" : "confirmed",
        });
        await incrementBudgetSpent(walletAddress, cost);
      }

      // 8h. Get the data
      const dataResponse = await getDataResponse(decision.api);

      // 8i. Data received step
      steps.push({
        type: "data_received",
        content: dataResponse,
        timestamp: now(),
      });

      // 8j. Agent response step
      steps.push({
        type: "agent_response",
        content: {
          message: `Here's what I found based on the ${decision.api} data.`,
          data: dataResponse?.data,
        },
        timestamp: now(),
      });
    }

    // Persist agent run to Supabase
    if (isSupabaseConfigured) {
      const walletAddress = store.wallet?.address ?? "0xDEMO";
      const totalSpent = steps
        .filter((s) => s.type === "payment")
        .reduce((sum, s) => sum + (Number((s.content as Record<string, unknown>).amount) || 0), 0);

      await insertAgentRun({
        wallet_address: walletAddress,
        query,
        steps: steps as unknown as Record<string, unknown>[],
        total_spent: totalSpent,
      });
    }

    return NextResponse.json({ success: true, steps });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[agent] Error:", message);

    return NextResponse.json(
      {
        success: false,
        error: message,
        steps,
      },
      { status: 500 }
    );
  }
}

// GET handler to return current store state
export async function GET() {
  const walletAddress = store.wallet?.address ?? "0xDEMO";

  // Try to read from Supabase if configured
  if (isSupabaseConfigured) {
    const budget = await getBudgetByWallet(walletAddress);

    if (budget) {
      return NextResponse.json({
        wallet: store.wallet,
        policy: budget.policy,
        transactions: store.transactions, // Could also fetch from Supabase
        budget: {
          totalSpent: budget.spent,
          dailyLimit: budget.policy.daily_limit,
          perRequestLimit: budget.policy.per_request_limit,
          remaining: budget.policy.daily_limit - budget.spent,
        },
      });
    }

    // No budget found in Supabase, create one with defaults
    const defaultBudget = await updateBudget({
      wallet_address: walletAddress,
      total_budget: 50.0,
      spent: 0,
      policy: {
        per_request_limit: store.perRequestLimit,
        daily_limit: store.dailyLimit,
        allowed_apis: ["funding-data", "market-analysis", "whale-dataset"],
      },
    });

    if (defaultBudget) {
      return NextResponse.json({
        wallet: store.wallet,
        policy: defaultBudget.policy,
        transactions: store.transactions,
        budget: {
          totalSpent: defaultBudget.spent,
          dailyLimit: defaultBudget.policy.daily_limit,
          perRequestLimit: defaultBudget.policy.per_request_limit,
          remaining: defaultBudget.policy.daily_limit - defaultBudget.spent,
        },
      });
    }
  }

  // Fallback to in-memory store
  return NextResponse.json({
    wallet: store.wallet,
    policy: store.policy,
    transactions: store.transactions,
    budget: {
      totalSpent: store.totalSpent,
      dailyLimit: store.dailyLimit,
      perRequestLimit: store.perRequestLimit,
      remaining: store.dailyLimit - store.totalSpent,
    },
  });
}
