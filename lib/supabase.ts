import { createClient } from "@supabase/supabase-js";

// Types for database tables
export interface Transaction {
  id?: string;
  wallet_address: string;
  api_endpoint: string;
  amount: number;
  token: string;
  tx_hash: string | null;
  status: "pending" | "confirmed" | "simulated" | "failed";
  created_at?: string;
}

export interface AgentRun {
  id?: string;
  wallet_address: string;
  query: string;
  steps: Record<string, unknown>[];
  total_spent: number;
  created_at?: string;
}

export interface Budget {
  wallet_address: string;
  total_budget: number;
  spent: number;
  policy: {
    per_request_limit: number;
    daily_limit: number;
    allowed_apis: string[];
  };
  updated_at?: string;
}

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn(
    "[supabase] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_KEY. Database operations will fail."
  );
}

export const supabase = createClient(supabaseUrl ?? "", supabaseServiceKey ?? "", {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Insert a new transaction record
 */
export async function insertTransaction(
  transaction: Omit<Transaction, "id" | "created_at">
): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from("transactions")
    .insert(transaction)
    .select()
    .single();

  if (error) {
    console.error("[supabase] Failed to insert transaction:", error.message);
    return null;
  }

  return data;
}

/**
 * Update or create a budget for a wallet
 */
export async function updateBudget(budget: Budget): Promise<Budget | null> {
  const { data, error } = await supabase
    .from("budgets")
    .upsert(
      {
        ...budget,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "wallet_address" }
    )
    .select()
    .single();

  if (error) {
    console.error("[supabase] Failed to update budget:", error.message);
    return null;
  }

  return data;
}

/**
 * Insert a new agent run record
 */
export async function insertAgentRun(
  run: Omit<AgentRun, "id" | "created_at">
): Promise<AgentRun | null> {
  const { data, error } = await supabase
    .from("agent_runs")
    .insert(run)
    .select()
    .single();

  if (error) {
    console.error("[supabase] Failed to insert agent run:", error.message);
    return null;
  }

  return data;
}

/**
 * Get budget by wallet address
 */
export async function getBudgetByWallet(walletAddress: string): Promise<Budget | null> {
  const { data, error } = await supabase
    .from("budgets")
    .select()
    .eq("wallet_address", walletAddress)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // No rows returned - wallet has no budget yet
      return null;
    }
    console.error("[supabase] Failed to get budget:", error.message);
    return null;
  }

  return data;
}

/**
 * Get transactions by wallet address
 */
export async function getTransactionsByWallet(
  walletAddress: string,
  limit: number = 50
): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select()
    .eq("wallet_address", walletAddress)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[supabase] Failed to get transactions:", error.message);
    return [];
  }

  return data ?? [];
}

/**
 * Get agent runs by wallet address
 */
export async function getAgentRunsByWallet(
  walletAddress: string,
  limit: number = 50
): Promise<AgentRun[]> {
  const { data, error } = await supabase
    .from("agent_runs")
    .select()
    .eq("wallet_address", walletAddress)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[supabase] Failed to get agent runs:", error.message);
    return [];
  }

  return data ?? [];
}

/**
 * Increment spent amount for a wallet's budget
 */
export async function incrementBudgetSpent(
  walletAddress: string,
  amount: number
): Promise<boolean> {
  const { error } = await supabase.rpc("increment_budget_spent", {
    p_wallet_address: walletAddress,
    p_amount: amount,
  });

  if (error) {
    console.error("[supabase] Failed to increment budget spent:", error.message);
    return false;
  }

  return true;
}
