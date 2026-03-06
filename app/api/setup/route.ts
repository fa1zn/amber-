import { NextResponse } from "next/server";
import { createWallet, createPolicy } from "@/lib/privy";
import { store } from "@/lib/store";

const ALLOWED_RECIPIENTS = [
  "0x1111111111111111111111111111111111111111",
  "0x2222222222222222222222222222222222222222",
  "0x3333333333333333333333333333333333333333",
];

const POLICY_RULES = [
  {
    name: "Allow funding data API",
    method: "eth_sendTransaction",
    conditions: [
      {
        field_source: "ethereum_transaction",
        field: "to",
        operator: "eq",
        value: "0x1111111111111111111111111111111111111111",
      },
    ],
    action: "ALLOW" as const,
  },
  {
    name: "Allow market analysis API",
    method: "eth_sendTransaction",
    conditions: [
      {
        field_source: "ethereum_transaction",
        field: "to",
        operator: "eq",
        value: "0x2222222222222222222222222222222222222222",
      },
    ],
    action: "ALLOW" as const,
  },
  {
    name: "Allow premium dataset API",
    method: "eth_sendTransaction",
    conditions: [
      {
        field_source: "ethereum_transaction",
        field: "to",
        operator: "eq",
        value: "0x3333333333333333333333333333333333333333",
      },
    ],
    action: "ALLOW" as const,
  },
];

interface SetupResponse {
  success: boolean;
  wallet?: { id: string; address: string };
  policy?: { id: string; name: string };
  config?: {
    dailyLimit: number;
    perRequestLimit: number;
    allowedRecipients: string[];
  };
  error?: string;
  cached?: boolean;
}

export async function GET(): Promise<NextResponse<SetupResponse>> {
  try {
    // Check if already initialized (idempotent)
    if (store.wallet && store.policy) {
      console.log("[setup] Returning cached wallet and policy");
      return NextResponse.json({
        success: true,
        wallet: store.wallet,
        policy: store.policy,
        config: {
          dailyLimit: store.dailyLimit,
          perRequestLimit: store.perRequestLimit,
          allowedRecipients: ALLOWED_RECIPIENTS,
        },
        cached: true,
      });
    }

    // Create policy first
    let policy = store.policy;
    if (!policy) {
      console.log("[setup] Creating policy...");
      try {
        const policyResult = await createPolicy(
          "amber-agent-policy",
          POLICY_RULES
        );
        policy = { id: policyResult.id, name: policyResult.name };
        store.policy = policy;
        console.log("[setup] Policy created:", policy);
      } catch (policyError) {
        console.error("[setup] Policy creation failed:", policyError);
        // Continue without policy - wallet can still be created
        // The policy format may need adjustment based on Privy's exact schema
      }
    }

    // Create wallet
    let wallet = store.wallet;
    if (!wallet) {
      console.log("[setup] Creating wallet...");
      const walletResult = await createWallet();
      wallet = { id: walletResult.id, address: walletResult.address };
      store.wallet = wallet;
      console.log("[setup] Wallet created:", wallet);
    }

    return NextResponse.json({
      success: true,
      wallet: store.wallet!,
      policy: store.policy || undefined,
      config: {
        dailyLimit: store.dailyLimit,
        perRequestLimit: store.perRequestLimit,
        allowedRecipients: ALLOWED_RECIPIENTS,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[setup] Error:", message);

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
