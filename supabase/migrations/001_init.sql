-- Amber Database Schema
-- Run this migration to set up the initial tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Transactions table
-- Stores all payment transactions made by agents
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_address TEXT NOT NULL,
  api_endpoint TEXT NOT NULL,
  amount DECIMAL(18, 6) NOT NULL,
  token TEXT NOT NULL DEFAULT 'USDC',
  tx_hash TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'simulated', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for querying transactions by wallet
CREATE INDEX IF NOT EXISTS idx_transactions_wallet ON transactions(wallet_address);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);

-- Agent runs table
-- Stores execution traces for each agent query
CREATE TABLE IF NOT EXISTS agent_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_address TEXT NOT NULL,
  query TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_spent DECIMAL(18, 6) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for querying agent runs by wallet
CREATE INDEX IF NOT EXISTS idx_agent_runs_wallet ON agent_runs(wallet_address);
CREATE INDEX IF NOT EXISTS idx_agent_runs_created_at ON agent_runs(created_at DESC);

-- Budgets table
-- Stores spending limits and policies for each wallet
CREATE TABLE IF NOT EXISTS budgets (
  wallet_address TEXT PRIMARY KEY,
  total_budget DECIMAL(18, 6) NOT NULL DEFAULT 0,
  spent DECIMAL(18, 6) NOT NULL DEFAULT 0,
  policy JSONB NOT NULL DEFAULT '{
    "per_request_limit": 5.0,
    "daily_limit": 50.0,
    "allowed_apis": ["funding-data", "market-analysis", "whale-dataset"]
  }'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Function to increment spent amount atomically
CREATE OR REPLACE FUNCTION increment_budget_spent(
  p_wallet_address TEXT,
  p_amount DECIMAL(18, 6)
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE budgets
  SET
    spent = spent + p_amount,
    updated_at = NOW()
  WHERE wallet_address = p_wallet_address;

  -- If no row was updated, insert a new budget with the spent amount
  IF NOT FOUND THEN
    INSERT INTO budgets (wallet_address, total_budget, spent, policy)
    VALUES (
      p_wallet_address,
      50.0, -- Default total budget
      p_amount,
      '{"per_request_limit": 5.0, "daily_limit": 50.0, "allowed_apis": ["funding-data", "market-analysis", "whale-dataset"]}'::jsonb
    );
  END IF;
END;
$$;

-- Function to reset daily spent (can be called by a cron job)
CREATE OR REPLACE FUNCTION reset_daily_spent()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE budgets
  SET
    spent = 0,
    updated_at = NOW();
END;
$$;

-- Row Level Security (RLS) policies
-- Enable RLS on all tables
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Service role can do everything (for backend operations)
CREATE POLICY "Service role full access on transactions" ON transactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on agent_runs" ON agent_runs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on budgets" ON budgets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
