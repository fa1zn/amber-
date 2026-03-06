// Mock x402 API definitions and response generators

import { getMarketData } from "./apis/market";

export interface MockAPI {
  name: string;
  description: string;
  priceUSDC: number;
  priceRaw: string;
  paymentAddress: string;
}

export interface APIInfo {
  name: string;
  description: string;
  priceUSDC: number;
}

export interface PaymentRequired {
  amount: number;
  amountRaw: string;
  asset: string;
  recipient: string;
  network: string;
  chainId: number;
  expiry: string;
  description: string;
}

export interface PaymentRequirements {
  status: 402;
  api: string;
  paymentRequired: PaymentRequired;
}

export interface FundingRound {
  company: string;
  amount: string;
  stage: string;
  lead: string;
  date: string;
}

export interface FundingDataResponse {
  source: "funding-data";
  timestamp: string;
  data: FundingRound[];
}

export interface MarketAnalysisData {
  btcPrice: string;
  ethPrice: string;
  sentiment: string;
  topMover: string;
  keyEvent: string;
  outlook: string;
}

export interface MarketAnalysisResponse {
  source: "market-analysis";
  timestamp: string;
  data: MarketAnalysisData;
}

export interface WhaleDatasetResponse {
  source: "whale-dataset";
  timestamp: string;
  data: { note: string };
}

export type DataResponse = FundingDataResponse | MarketAnalysisResponse | WhaleDatasetResponse;

const MOCK_APIS: MockAPI[] = [
  {
    name: "funding-data",
    description: "Latest AI startup funding rounds and venture capital activity",
    priceUSDC: 0.5,
    priceRaw: "500000", // USDC has 6 decimals
    paymentAddress: "0x1111111111111111111111111111111111111111",
  },
  {
    name: "market-analysis",
    description: "Real-time crypto market analysis with sentiment and trends",
    priceUSDC: 2.0,
    priceRaw: "2000000",
    paymentAddress: "0x2222222222222222222222222222222222222222",
  },
  {
    name: "whale-dataset",
    description: "Premium dataset of whale wallet movements and holdings",
    priceUSDC: 200.0,
    priceRaw: "200000000",
    paymentAddress: "0x3333333333333333333333333333333333333333",
  },
];

/**
 * Get all available APIs (public info only)
 */
export function getAPIs(): APIInfo[] {
  return MOCK_APIS.map(({ name, description, priceUSDC }) => ({
    name,
    description,
    priceUSDC,
  }));
}

/**
 * Get x402-style payment requirements for an API
 */
export function getPaymentRequirements(apiName: string): PaymentRequirements | null {
  const api = MOCK_APIS.find((a) => a.name === apiName);
  if (!api) return null;

  return {
    status: 402,
    api: apiName,
    paymentRequired: {
      amount: api.priceUSDC,
      amountRaw: api.priceRaw,
      asset: "USDC",
      recipient: api.paymentAddress,
      network: "base-sepolia",
      chainId: 84532,
      expiry: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      description: api.description,
    },
  };
}

/**
 * Get data response for an API (fetches real data where available)
 */
export async function getDataResponse(apiName: string): Promise<DataResponse | null> {
  if (apiName === "funding-data") {
    return {
      source: "funding-data",
      timestamp: new Date().toISOString(),
      data: [
        {
          company: "Nexus AI",
          amount: "$42M",
          stage: "Series B",
          lead: "Sequoia Capital",
          date: "2026-02-28",
        },
        {
          company: "Cortex Labs",
          amount: "$18M",
          stage: "Series A",
          lead: "a16z",
          date: "2026-02-25",
        },
        {
          company: "SynthFlow",
          amount: "$8.5M",
          stage: "Seed",
          lead: "Y Combinator",
          date: "2026-02-20",
        },
        {
          company: "AgentStack",
          amount: "$31M",
          stage: "Series A",
          lead: "Founders Fund",
          date: "2026-02-18",
        },
        {
          company: "ModelForge",
          amount: "$55M",
          stage: "Series B",
          lead: "Lightspeed",
          date: "2026-02-15",
        },
      ],
    };
  }

  if (apiName === "market-analysis") {
    // Fetch real market data from CoinGecko
    const marketData = await getMarketData();
    return {
      source: "market-analysis",
      timestamp: new Date().toISOString(),
      data: marketData,
    };
  }

  if (apiName === "whale-dataset") {
    return {
      source: "whale-dataset",
      timestamp: new Date().toISOString(),
      data: {
        note: "This response should never appear - policy should block the $200 payment",
      },
    };
  }

  return null;
}
