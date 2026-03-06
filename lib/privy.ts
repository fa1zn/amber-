// Privy Server Wallet REST API Client

const BASE_URL = "https://api.privy.io";

// Request/Response Interfaces

interface CreateWalletRequest {
  chain_type: "ethereum";
}

interface CreateWalletResponse {
  id: string;
  address: string;
  chain_type: string;
}

interface GetWalletResponse {
  id: string;
  address: string;
  chain_type: string;
  created_at: string;
  policy_ids?: string[];
}

interface PolicyCondition {
  field_source: string;
  field: string;
  operator: string;
  value: string;
}

interface PolicyRule {
  name: string;
  method: string;
  conditions: PolicyCondition[];
  action: "ALLOW" | "DENY";
}

interface CreatePolicyRequest {
  version: string;
  name: string;
  chain_type: "ethereum";
  rules: PolicyRule[];
}

interface CreatePolicyResponse {
  id: string;
  name: string;
}

interface SendTransactionRequest {
  method: "eth_sendTransaction";
  caip2: string;
  params: {
    transaction: {
      to: string;
      value: string;
    };
  };
}

interface SendTransactionResponse {
  hash: string;
  caip2: string;
}

interface PrivyErrorResponse {
  error: string;
  message?: string;
}

// Helper function to get auth headers
function getAuthHeaders(): HeadersInit {
  const appId = process.env.PRIVY_APP_ID;
  const appSecret = process.env.PRIVY_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error("PRIVY_APP_ID and PRIVY_APP_SECRET must be set");
  }

  const basicAuth = Buffer.from(`${appId}:${appSecret}`).toString("base64");

  return {
    "Content-Type": "application/json",
    Authorization: `Basic ${basicAuth}`,
    "privy-app-id": appId,
  };
}

// Helper function to handle API responses
async function handleResponse<T>(response: Response, endpoint: string): Promise<T> {
  const responseBody = await response.text();

  console.log(`[Privy API] Response from ${endpoint}:`, {
    status: response.status,
    body: responseBody,
  });

  if (!response.ok) {
    let errorMessage = `Privy API error: ${response.status}`;
    try {
      const errorData: PrivyErrorResponse = JSON.parse(responseBody);
      errorMessage = errorData.message || errorData.error || errorMessage;
    } catch {
      errorMessage = responseBody || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return JSON.parse(responseBody) as T;
}

/**
 * Create a new Ethereum wallet
 */
export async function createWallet(): Promise<CreateWalletResponse> {
  const endpoint = "/v1/wallets";
  const body: CreateWalletRequest = { chain_type: "ethereum" };

  console.log(`[Privy API] POST ${endpoint}`, { body });

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });

  return handleResponse<CreateWalletResponse>(response, endpoint);
}

/**
 * Get wallet details by ID
 */
export async function getWallet(walletId: string): Promise<GetWalletResponse> {
  const endpoint = `/v1/wallets/${walletId}`;

  console.log(`[Privy API] GET ${endpoint}`);

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  return handleResponse<GetWalletResponse>(response, endpoint);
}

/**
 * Create a policy with rules
 */
export async function createPolicy(
  name: string,
  rules: PolicyRule[]
): Promise<CreatePolicyResponse> {
  const endpoint = "/v1/policies";
  const body: CreatePolicyRequest = {
    version: "1.0",
    name,
    chain_type: "ethereum",
    rules,
  };

  console.log(`[Privy API] POST ${endpoint}`, { body });

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });

  return handleResponse<CreatePolicyResponse>(response, endpoint);
}

/**
 * Send a transaction from a wallet
 * Uses Base Sepolia (eip155:84532)
 */
export async function sendTransaction(
  walletId: string,
  to: string,
  value: string
): Promise<SendTransactionResponse> {
  const endpoint = `/v1/wallets/${walletId}/rpc`;
  const body: SendTransactionRequest = {
    method: "eth_sendTransaction",
    caip2: "eip155:84532",
    params: {
      transaction: {
        to,
        value,
      },
    },
  };

  console.log(`[Privy API] POST ${endpoint}`, { body });

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });

  return handleResponse<SendTransactionResponse>(response, endpoint);
}
