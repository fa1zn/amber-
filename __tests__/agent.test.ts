import { getAgentDecision, AgentDecision, BudgetInfo, ApiInfo } from "@/lib/agent";

// Mock the Anthropic SDK
jest.mock("@anthropic-ai/sdk", () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      messages: {
        create: jest.fn(),
      },
    })),
  };
});

// Get the mocked Anthropic class
import Anthropic from "@anthropic-ai/sdk";
const MockedAnthropic = Anthropic as jest.MockedClass<typeof Anthropic>;

describe("lib/agent.ts", () => {
  const mockApis: ApiInfo[] = [
    { name: "funding-data", description: "AI startup funding data", priceUSDC: 0.5 },
    { name: "market-analysis", description: "Crypto market analysis", priceUSDC: 2.0 },
    { name: "whale-dataset", description: "Whale wallet data", priceUSDC: 200.0 },
  ];

  const defaultBudget: BudgetInfo = {
    spent: 0,
    dailyLimit: 50,
    perRequestLimit: 5,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("correctly identifies premium API need", () => {
    it("should identify funding-data API for funding-related queries", async () => {
      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              reasoning: "User is asking about AI startup funding. The funding-data API is the best match.",
              action: "pay",
              api: "funding-data",
              cost: 0.5,
              message: "I'll fetch the latest AI startup funding data for you.",
            }),
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "What are the latest AI startup funding rounds?",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("pay");
      expect(decision.api).toBe("funding-data");
      expect(decision.cost).toBe(0.5);
    });

    it("should identify market-analysis API for market-related queries", async () => {
      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              reasoning: "User wants market sentiment. The market-analysis API is appropriate.",
              action: "pay",
              api: "market-analysis",
              cost: 2.0,
              message: "I'll get the latest crypto market analysis.",
            }),
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Give me crypto market sentiment analysis",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("pay");
      expect(decision.api).toBe("market-analysis");
      expect(decision.cost).toBe(2.0);
    });
  });

  describe("respects budget limits", () => {
    it("should ask_human when cost exceeds per-request limit", async () => {
      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              reasoning: "The whale-dataset costs $200, which exceeds the $5 per-request limit.",
              action: "ask_human",
              api: "whale-dataset",
              cost: 200.0,
              message: "This request costs $200, which exceeds my spending limit. Do you approve?",
            }),
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Show me whale wallet data",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("ask_human");
      expect(decision.cost).toBe(200.0);
    });

    it("should decline when daily budget is exhausted", async () => {
      const exhaustedBudget: BudgetInfo = {
        spent: 49.5,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              reasoning: "The market-analysis costs $2, but only $0.50 remains in daily budget.",
              action: "decline",
              api: "market-analysis",
              cost: 2.0,
              message: "I don't have enough daily budget remaining for this request.",
            }),
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Get market analysis",
        mockApis,
        exhaustedBudget
      );

      expect(decision.action).toBe("decline");
    });
  });

  describe("graceful fallback on failure", () => {
    it("should return fallback decision when API call fails", async () => {
      const mockCreate = jest.fn().mockRejectedValue(new Error("API rate limited"));
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Get funding data",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("decline");
      expect(decision.reasoning).toContain("API error");
    });

    it("should return fallback decision when response is malformed JSON", async () => {
      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: "This is not valid JSON",
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Get funding data",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("decline");
      expect(decision.reasoning).toBe("Failed to parse response");
    });

    it("should return fallback decision when response has missing fields", async () => {
      const mockResponse = {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              // Missing required fields
              action: "pay",
            }),
          },
        ],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Get funding data",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("decline");
    });

    it("should return fallback when no text content in response", async () => {
      const mockResponse = {
        content: [],
      };

      const mockCreate = jest.fn().mockResolvedValue(mockResponse);
      MockedAnthropic.mockImplementation(() => ({
        messages: { create: mockCreate },
      }) as unknown as Anthropic);

      const decision = await getAgentDecision(
        "Get funding data",
        mockApis,
        defaultBudget
      );

      expect(decision.action).toBe("decline");
    });
  });
});
