/**
 * Integration tests for POST /api/agent
 */

import { NextRequest } from "next/server";

// Mock Supabase entirely
jest.mock("@/lib/supabase", () => ({
  insertTransaction: jest.fn().mockResolvedValue({ id: "tx-123" }),
  insertAgentRun: jest.fn().mockResolvedValue({ id: "run-123" }),
  updateBudget: jest.fn().mockResolvedValue(null),
  getBudgetByWallet: jest.fn().mockResolvedValue(null),
  incrementBudgetSpent: jest.fn().mockResolvedValue(true),
}));

// Mock Privy sendTransaction
jest.mock("@/lib/privy", () => ({
  sendTransaction: jest.fn().mockRejectedValue(new Error("No testnet funds")),
}));

// Mock Anthropic SDK
jest.mock("@anthropic-ai/sdk", () => {
  return {
    __esModule: true,
    default: jest.fn(),
  };
});

import Anthropic from "@anthropic-ai/sdk";
const MockedAnthropic = Anthropic as jest.MockedClass<typeof Anthropic>;

// Import the route handler after mocks are set up
import { POST } from "@/app/api/agent/route";
import { store } from "@/lib/store";

// Helper to create NextRequest
function createRequest(body: object): NextRequest {
  return new NextRequest("http://localhost:3000/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Helper to setup mock Claude response
function mockClaudeResponse(response: object) {
  const mockCreate = jest.fn().mockResolvedValue({
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(response),
      },
    ],
  });

  MockedAnthropic.mockImplementation(() => ({
    messages: { create: mockCreate },
  }) as unknown as Anthropic);

  return mockCreate;
}

describe("POST /api/agent", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset store to default state with test wallet
    store.wallet = { id: "test-wallet-id", address: "0xTEST" };
    store.totalSpent = 0;
    store.dailyLimit = 50;
    store.perRequestLimit = 5;
    store.transactions = [];
    store.policy = {
      maxPerTransaction: 5,
      dailyLimit: 50,
      allowedRecipients: [
        "0x1111111111111111111111111111111111111111",
        "0x2222222222222222222222222222222222222222",
        "0x3333333333333333333333333333333333333333",
      ],
    };
  });

  describe("Happy path: valid query + funded wallet", () => {
    it("should return steps with at least one payment for valid query", async () => {
      mockClaudeResponse({
        reasoning: "User wants AI funding data. The funding-data API is perfect.",
        action: "pay",
        api: "funding-data",
        cost: 0.5,
        message: "I'll fetch the latest AI startup funding data.",
      });

      const request = createRequest({
        query: "What are the latest AI startup funding rounds?",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.steps).toBeDefined();
      expect(Array.isArray(data.steps)).toBe(true);

      // Should have payment step
      const paymentStep = data.steps.find(
        (step: { type: string }) => step.type === "payment"
      );
      expect(paymentStep).toBeDefined();
      expect(paymentStep.content.amount).toBe(0.5);
      expect(paymentStep.content.asset).toBe("USDC");
    });

    it("should include all expected step types for successful payment", async () => {
      mockClaudeResponse({
        reasoning: "Market analysis requested.",
        action: "pay",
        api: "market-analysis",
        cost: 2.0,
        message: "Fetching market data.",
      });

      const request = createRequest({
        query: "Give me crypto market sentiment",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      const stepTypes = data.steps.map((s: { type: string }) => s.type);

      expect(stepTypes).toContain("user_query");
      expect(stepTypes).toContain("agent_thinking");
      expect(stepTypes).toContain("api_discovery");
      expect(stepTypes).toContain("policy_check");
      expect(stepTypes).toContain("payment");
      expect(stepTypes).toContain("data_received");
      expect(stepTypes).toContain("agent_response");
    });

    it("should update store spent amount after payment", async () => {
      mockClaudeResponse({
        reasoning: "Funding data requested.",
        action: "pay",
        api: "funding-data",
        cost: 0.5,
        message: "Getting funding data.",
      });

      const initialSpent = store.totalSpent;

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      await POST(request);

      expect(store.totalSpent).toBe(initialSpent + 0.5);
    });
  });

  describe("Budget exceeded: 0 budget wallet", () => {
    it("should return blocked step when daily budget exhausted", async () => {
      // Set wallet to exhausted budget
      store.totalSpent = 50;
      store.dailyLimit = 50;

      mockClaudeResponse({
        reasoning: "User wants data but budget is exhausted.",
        action: "decline",
        api: "funding-data",
        cost: 0.5,
        message: "I don't have enough budget remaining.",
      });

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should NOT have payment step
      const paymentStep = data.steps.find(
        (step: { type: string }) => step.type === "payment"
      );
      expect(paymentStep).toBeUndefined();
    });

    it("should return blocked step when cost exceeds per-request limit", async () => {
      mockClaudeResponse({
        reasoning: "Whale data costs $200, exceeds $5 limit.",
        action: "ask_human",
        api: "whale-dataset",
        cost: 200,
        message: "This costs $200, which exceeds my spending limit.",
      });

      const request = createRequest({
        query: "Show me whale wallet data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have blocked step
      const blockedStep = data.steps.find(
        (step: { type: string }) => step.type === "blocked"
      );
      expect(blockedStep).toBeDefined();
      expect(blockedStep.content.reason).toBe("Requires human approval");

      // Should NOT have payment step
      const paymentStep = data.steps.find(
        (step: { type: string }) => step.type === "payment"
      );
      expect(paymentStep).toBeUndefined();
    });

    it("should block when policy check fails", async () => {
      // Agent decides to pay, but we'll make the policy check fail
      // by having cost exceed remaining budget
      store.totalSpent = 49.9;
      store.dailyLimit = 50;

      mockClaudeResponse({
        reasoning: "Market analysis requested.",
        action: "pay",
        api: "market-analysis",
        cost: 2.0,
        message: "Fetching market data.",
      });

      const request = createRequest({
        query: "Get market analysis",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have policy_check step that failed
      const policyStep = data.steps.find(
        (step: { type: string }) => step.type === "policy_check"
      );
      expect(policyStep).toBeDefined();
      expect(policyStep.content.passed).toBe(false);

      // Should have blocked step
      const blockedStep = data.steps.find(
        (step: { type: string }) => step.type === "blocked"
      );
      expect(blockedStep).toBeDefined();
      expect(blockedStep.content.reason).toBe("Policy violation");

      // Should NOT have payment step
      const paymentStep = data.steps.find(
        (step: { type: string }) => step.type === "payment"
      );
      expect(paymentStep).toBeUndefined();
    });
  });

  describe("API failure: agent handles gracefully", () => {
    it("should handle Claude API failure gracefully", async () => {
      const mockCreate = jest.fn().mockRejectedValue(new Error("API rate limited"));
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have agent_thinking step with fallback
      const thinkingStep = data.steps.find(
        (step: { type: string }) => step.type === "agent_thinking"
      );
      expect(thinkingStep).toBeDefined();
      expect(thinkingStep.content.action).toBe("decline");
    });

    it("should handle malformed Claude response", async () => {
      const mockCreate = jest.fn().mockResolvedValue({
        content: [
          {
            type: "text" as const,
            text: "This is not valid JSON at all",
          },
        ],
      });
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have steps with fallback decision
      expect(data.steps.length).toBeGreaterThan(0);
    });

    it("should handle unknown API gracefully", async () => {
      mockClaudeResponse({
        reasoning: "Using special API.",
        action: "pay",
        api: "unknown-premium-api",
        cost: 1.0,
        message: "Getting data from unknown API.",
      });

      const request = createRequest({
        query: "Get special data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have blocked step for unknown API
      const blockedStep = data.steps.find(
        (step: { type: string }) => step.type === "blocked"
      );
      expect(blockedStep).toBeDefined();
      expect(blockedStep.content.reason).toBe("API not found");
    });

    it("should handle transaction failure and simulate payment", async () => {
      // sendTransaction is already mocked to reject
      mockClaudeResponse({
        reasoning: "Funding data requested.",
        action: "pay",
        api: "funding-data",
        cost: 0.5,
        message: "Getting funding data.",
      });

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Should have payment step marked as simulated
      const paymentStep = data.steps.find(
        (step: { type: string }) => step.type === "payment"
      );
      expect(paymentStep).toBeDefined();
      expect(paymentStep.content.simulated).toBe(true);
      expect(paymentStep.content.transactionHash).toBeNull();
    });
  });

  describe("Empty query: 400 validation error", () => {
    it("should return 400 for empty query string", async () => {
      const request = createRequest({
        query: "",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain("Missing or invalid query");
    });

    it("should handle whitespace-only query (not validated as empty)", async () => {
      // Note: Current implementation does not trim whitespace
      // Whitespace-only queries are technically allowed
      mockClaudeResponse({
        reasoning: "Empty query.",
        action: "decline",
        api: null,
        cost: null,
        message: "I need a question to help you.",
      });

      const request = createRequest({
        query: "   ",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      // Current behavior: whitespace-only is NOT validated as empty
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("should return 400 for missing query field", async () => {
      const request = createRequest({
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });

    it("should return 400 for non-string query", async () => {
      const request = createRequest({
        query: 12345,
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });
  });

  describe("Step structure validation", () => {
    it("should include timestamp in all steps", async () => {
      mockClaudeResponse({
        reasoning: "Processing query.",
        action: "decline",
        api: null,
        cost: null,
        message: "Cannot help with this.",
      });

      const request = createRequest({
        query: "Hello",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      data.steps.forEach((step: { timestamp: string }) => {
        expect(step.timestamp).toBeDefined();
        expect(new Date(step.timestamp).toISOString()).toBe(step.timestamp);
      });
    });

    it("should include content in all steps", async () => {
      mockClaudeResponse({
        reasoning: "Processing query.",
        action: "pay",
        api: "funding-data",
        cost: 0.5,
        message: "Getting data.",
      });

      const request = createRequest({
        query: "Get funding data",
        walletAddress: "0xTEST",
      });

      const response = await POST(request);
      const data = await response.json();

      data.steps.forEach((step: { content: unknown }) => {
        expect(step.content).toBeDefined();
      });
    });
  });
});
