// Real funding rate data from Hyperliquid API

export interface FundingRate {
  asset: string;
  fundingRate: string;
  annualizedRate: string;
  nextFundingTime: string;
}

export interface FundingRatesData {
  rates: FundingRate[];
  source: string;
}

interface AssetCtx {
  funding: string;
  openInterest: string;
  prevDayPx: string;
  dayNtlVlm: string;
  premium: string;
  oraclePx: string;
  markPx: string;
  midPx: string;
  impactPxs: string[];
}

interface AssetMeta {
  name: string;
  szDecimals: number;
  maxLeverage: number;
  onlyIsolated: boolean;
}

interface HyperliquidMeta {
  universe: AssetMeta[];
}

type HyperliquidResponse = [HyperliquidMeta, AssetCtx[]];

const HYPERLIQUID_API_URL = "https://api.hyperliquid.xyz/info";
const TARGET_ASSETS = ["BTC", "ETH", "SOL"];

// In-memory cache
let cachedData: FundingRatesData | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL_MS = 10000; // 10 seconds

// Mock data to fall back to on API failure
const MOCK_FUNDING_DATA: FundingRatesData = {
  rates: [
    {
      asset: "BTC",
      fundingRate: "0.0042%",
      annualizedRate: "15.33%",
      nextFundingTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      asset: "ETH",
      fundingRate: "0.0038%",
      annualizedRate: "13.87%",
      nextFundingTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      asset: "SOL",
      fundingRate: "0.0125%",
      annualizedRate: "45.63%",
      nextFundingTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    },
  ],
  source: "mock",
};

function formatFundingRate(rate: number): string {
  return `${(rate * 100).toFixed(4)}%`;
}

function calculateAnnualizedRate(hourlyRate: number): string {
  // Funding is paid every 8 hours (3x per day), so annualized = rate * 3 * 365
  const annualized = hourlyRate * 3 * 365 * 100;
  return `${annualized.toFixed(2)}%`;
}

function getNextFundingTime(): string {
  // Hyperliquid funding occurs every 8 hours at 00:00, 08:00, 16:00 UTC
  const now = new Date();
  const currentHour = now.getUTCHours();

  let nextFundingHour: number;
  if (currentHour < 8) {
    nextFundingHour = 8;
  } else if (currentHour < 16) {
    nextFundingHour = 16;
  } else {
    nextFundingHour = 24; // Next day 00:00
  }

  const nextFunding = new Date(now);
  nextFunding.setUTCHours(nextFundingHour % 24, 0, 0, 0);
  if (nextFundingHour === 24) {
    nextFunding.setUTCDate(nextFunding.getUTCDate() + 1);
  }

  return nextFunding.toISOString();
}

export async function getFundingRates(): Promise<FundingRatesData> {
  // Check cache first
  const now = Date.now();
  if (cachedData && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedData;
  }

  try {
    const response = await fetch(HYPERLIQUID_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "metaAndAssetCtxs" }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.warn(
        `[funding] Hyperliquid API returned ${response.status}: ${response.statusText}. Falling back to mock data.`
      );
      return MOCK_FUNDING_DATA;
    }

    const data: HyperliquidResponse = await response.json();
    const [meta, assetCtxs] = data;

    if (!meta?.universe || !assetCtxs) {
      console.warn("[funding] Hyperliquid response missing expected data. Falling back to mock data.");
      return MOCK_FUNDING_DATA;
    }

    // Build a map of asset name to index
    const assetIndexMap = new Map<string, number>();
    meta.universe.forEach((asset, index) => {
      assetIndexMap.set(asset.name, index);
    });

    const nextFundingTime = getNextFundingTime();
    const rates: FundingRate[] = [];

    for (const targetAsset of TARGET_ASSETS) {
      const index = assetIndexMap.get(targetAsset);
      if (index !== undefined && assetCtxs[index]) {
        const ctx = assetCtxs[index];
        const fundingRate = parseFloat(ctx.funding);

        rates.push({
          asset: targetAsset,
          fundingRate: formatFundingRate(fundingRate),
          annualizedRate: calculateAnnualizedRate(fundingRate),
          nextFundingTime,
        });
      }
    }

    if (rates.length === 0) {
      console.warn("[funding] No target assets found in Hyperliquid response. Falling back to mock data.");
      return MOCK_FUNDING_DATA;
    }

    const result: FundingRatesData = {
      rates,
      source: "hyperliquid",
    };

    // Update cache
    cachedData = result;
    cacheTimestamp = now;

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.warn(`[funding] Failed to fetch Hyperliquid data: ${message}. Falling back to mock data.`);
    return MOCK_FUNDING_DATA;
  }
}
