// Real whale transaction data from Etherscan API

export interface WhaleTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timestamp: string;
  blockNumber: string;
}

export interface WhaleData {
  address: string;
  label: string;
  transactions: WhaleTransaction[];
  source: string;
}

interface EtherscanTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timeStamp: string;
  blockNumber: string;
  isError: string;
}

interface EtherscanResponse {
  status: string;
  message: string;
  result: EtherscanTransaction[] | string;
}

const VITALIK_ADDRESS = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const ETHERSCAN_API_URL = "https://api.etherscan.io/api";
const MIN_VALUE_ETH = 1;
const MIN_VALUE_WEI = BigInt(MIN_VALUE_ETH) * BigInt(10 ** 18);

// Mock data to fall back to on API failure
const MOCK_WHALE_DATA: WhaleData = {
  address: VITALIK_ADDRESS,
  label: "vitalik.eth",
  transactions: [
    {
      hash: "0x1234...abcd",
      from: VITALIK_ADDRESS,
      to: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
      value: "50.0 ETH",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      blockNumber: "19500000",
    },
    {
      hash: "0x5678...efgh",
      from: "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B",
      to: VITALIK_ADDRESS,
      value: "100.0 ETH",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      blockNumber: "19495000",
    },
    {
      hash: "0x9abc...ijkl",
      from: VITALIK_ADDRESS,
      to: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984",
      value: "25.0 ETH",
      timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      blockNumber: "19490000",
    },
  ],
  source: "mock",
};

function formatEthValue(weiValue: string): string {
  const wei = BigInt(weiValue);
  const eth = Number(wei) / 10 ** 18;
  return `${eth.toFixed(2)} ETH`;
}

function truncateHash(hash: string): string {
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export async function getWhaleData(): Promise<WhaleData> {
  const apiKey = process.env.ETHERSCAN_API_KEY;

  if (!apiKey) {
    console.warn("[whale] ETHERSCAN_API_KEY not set. Falling back to mock data.");
    return MOCK_WHALE_DATA;
  }

  try {
    const url = new URL(ETHERSCAN_API_URL);
    url.searchParams.set("module", "account");
    url.searchParams.set("action", "txlist");
    url.searchParams.set("address", VITALIK_ADDRESS);
    url.searchParams.set("startblock", "0");
    url.searchParams.set("endblock", "99999999");
    url.searchParams.set("page", "1");
    url.searchParams.set("offset", "100"); // Fetch more to filter
    url.searchParams.set("sort", "desc");
    url.searchParams.set("apikey", apiKey);

    const response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.warn(
        `[whale] Etherscan API returned ${response.status}: ${response.statusText}. Falling back to mock data.`
      );
      return MOCK_WHALE_DATA;
    }

    const data: EtherscanResponse = await response.json();

    if (data.status !== "1" || !Array.isArray(data.result)) {
      console.warn(`[whale] Etherscan API error: ${data.message}. Falling back to mock data.`);
      return MOCK_WHALE_DATA;
    }

    // Filter transactions with value > 1 ETH and no errors
    const largeTxs = data.result
      .filter((tx) => {
        if (tx.isError === "1") return false;
        try {
          return BigInt(tx.value) >= MIN_VALUE_WEI;
        } catch {
          return false;
        }
      })
      .slice(0, 5); // Take first 5 (already sorted desc)

    if (largeTxs.length === 0) {
      console.warn("[whale] No large transactions found. Falling back to mock data.");
      return MOCK_WHALE_DATA;
    }

    const transactions: WhaleTransaction[] = largeTxs.map((tx) => ({
      hash: truncateHash(tx.hash),
      from: truncateAddress(tx.from),
      to: truncateAddress(tx.to),
      value: formatEthValue(tx.value),
      timestamp: new Date(parseInt(tx.timeStamp) * 1000).toISOString(),
      blockNumber: tx.blockNumber,
    }));

    return {
      address: VITALIK_ADDRESS,
      label: "vitalik.eth",
      transactions,
      source: "etherscan",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.warn(`[whale] Failed to fetch Etherscan data: ${message}. Falling back to mock data.`);
    return MOCK_WHALE_DATA;
  }
}
