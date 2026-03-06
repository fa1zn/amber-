import { NextRequest, NextResponse } from "next/server";
import {
  getBudgetByWallet,
  updateBudget,
  getTransactionsByWallet,
} from "@/lib/supabase";

const DEFAULT_BUDGET = {
  total_budget: 5.0,
  spent: 0,
  policy: {
    per_request_limit: 5.0,
    daily_limit: 50.0,
    allowed_apis: ["funding-data", "market-analysis", "whale-dataset"],
  },
};

// GET /api/budget?wallet=0x...
export async function GET(request: NextRequest) {
  const walletAddress = request.nextUrl.searchParams.get("wallet");

  if (!walletAddress) {
    return NextResponse.json(
      { success: false, error: "Missing wallet address" },
      { status: 400 }
    );
  }

  try {
    // Try to get existing budget
    let budget = await getBudgetByWallet(walletAddress);

    // Auto-init budget on first connect
    if (!budget) {
      budget = await updateBudget({
        wallet_address: walletAddress,
        ...DEFAULT_BUDGET,
      });
    }

    // Get transactions for this wallet
    const transactions = await getTransactionsByWallet(walletAddress, 50);

    if (!budget) {
      // Fallback if Supabase not configured
      return NextResponse.json({
        success: true,
        budget: {
          wallet_address: walletAddress,
          ...DEFAULT_BUDGET,
        },
        transactions: [],
      });
    }

    return NextResponse.json({
      success: true,
      budget,
      transactions,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[budget] Error:", message);

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

// POST /api/budget - Update budget policy
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    // Support both wallet_address and wallet for flexibility
    const walletAddress = body.wallet_address || body.wallet;
    const totalBudget = body.total_budget ?? body.totalBudget;
    const policy = body.policy;

    if (!walletAddress) {
      return NextResponse.json(
        { success: false, error: "Missing wallet address" },
        { status: 400 }
      );
    }

    // Get current budget to preserve spent amount
    const currentBudget = await getBudgetByWallet(walletAddress);
    const spent = currentBudget?.spent ?? 0;

    const budget = await updateBudget({
      wallet_address: walletAddress,
      total_budget: totalBudget ?? DEFAULT_BUDGET.total_budget,
      spent,
      policy: policy ?? DEFAULT_BUDGET.policy,
    });

    return NextResponse.json({
      success: true,
      budget,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[budget] Error:", message);

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
