// In-memory state store for Amber agent

export interface Wallet {
  id: string;
  address: string;
}

export interface Policy {
  id: string;
  name: string;
}

export interface Transaction {
  timestamp: string;
  api: string;
  amount: number;
  status: string;
}

export interface AmberStore {
  wallet: Wallet | null;
  policy: Policy | null;
  transactions: Transaction[];
  totalSpent: number;
  dailyLimit: number;
  perRequestLimit: number;
}

export const store: AmberStore = {
  wallet: null,
  policy: null,
  transactions: [],
  totalSpent: 0,
  dailyLimit: 50,
  perRequestLimit: 5,
};
