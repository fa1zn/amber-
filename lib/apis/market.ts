// Real market data from CoinGecko API

import { MarketAnalysisData } from "../x402";

interface CoinGeckoPrice {
  usd: number;
  usd_24h_change: number;
  usd_market_cap: number;
}

interface CoinGeckoResponse {
  ethereum?: CoinGeckoPrice;
  bitcoin?: CoinGeckoPrice;
  solana?: CoinGeckoPrice;
}

const COINGECKO_API_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=ethereum,bitcoin,solana&vs_currencies=usd&include_24hr_change=true&include_market_cap=true";

// Mock data to fall back to on API failure
const MOCK_MARKET_DATA: MarketAnalysisData = {
  btcPrice: "$97,842",
  ethPrice: "$3,421",
  sentiment: "Bullish",
  topMover: "SOL +12.4%",
  keyEvent: "SEC approves spot ETH options trading",
  outlook: "Institutional inflows accelerating. Agent wallet adoption up 340% QoQ.",
};

function formatPrice(price: number): string {
  return `$${price.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function formatChange(change: number): string {
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(1)}%`;
}

function determineSentiment(btcChange: number, ethChange: number): string {
  const avgChange = (btcChange + ethChange) / 2;
  if (avgChange > 5) return "Very Bullish";
  if (avgChange > 1) return "Bullish";
  if (avgChange > -1) return "Neutral";
  if (avgChange > -5) return "Bearish";
  return "Very Bearish";
}

function determineTopMover(data: CoinGeckoResponse): string {
  const coins = [
    { name: "BTC", change: data.bitcoin?.usd_24h_change ?? 0 },
    { name: "ETH", change: data.ethereum?.usd_24h_change ?? 0 },
    { name: "SOL", change: data.solana?.usd_24h_change ?? 0 },
  ];

  const topMover = coins.reduce((max, coin) =>
    Math.abs(coin.change) > Math.abs(max.change) ? coin : max
  );

  return `${topMover.name} ${formatChange(topMover.change)}`;
}

function generateOutlook(data: CoinGeckoResponse): string {
  const btcChange = data.bitcoin?.usd_24h_change ?? 0;
  const ethChange = data.ethereum?.usd_24h_change ?? 0;
  const avgChange = (btcChange + ethChange) / 2;

  if (avgChange > 3) {
    return "Strong momentum across major assets. Market showing signs of accumulation.";
  } else if (avgChange > 0) {
    return "Modest gains with steady volume. Watch for breakout above resistance levels.";
  } else if (avgChange > -3) {
    return "Slight pullback in progress. Support levels holding for now.";
  } else {
    return "Correction underway. Monitor key support zones for potential reversal signals.";
  }
}

export async function getMarketData(): Promise<MarketAnalysisData> {
  try {
    const response = await fetch(COINGECKO_API_URL, {
      headers: {
        Accept: "application/json",
      },
      // CoinGecko recommends a timeout
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.warn(
        `[market] CoinGecko API returned ${response.status}: ${response.statusText}. Falling back to mock data.`
      );
      return MOCK_MARKET_DATA;
    }

    const data: CoinGeckoResponse = await response.json();

    // Validate we have the expected data
    if (!data.bitcoin?.usd || !data.ethereum?.usd) {
      console.warn("[market] CoinGecko response missing expected data. Falling back to mock data.");
      return MOCK_MARKET_DATA;
    }

    const btcChange = data.bitcoin.usd_24h_change ?? 0;
    const ethChange = data.ethereum.usd_24h_change ?? 0;

    return {
      btcPrice: formatPrice(data.bitcoin.usd),
      ethPrice: formatPrice(data.ethereum.usd),
      sentiment: determineSentiment(btcChange, ethChange),
      topMover: determineTopMover(data),
      keyEvent: `BTC ${formatChange(btcChange)} | ETH ${formatChange(ethChange)} (24h)`,
      outlook: generateOutlook(data),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.warn(`[market] Failed to fetch CoinGecko data: ${message}. Falling back to mock data.`);
    return MOCK_MARKET_DATA;
  }
}
