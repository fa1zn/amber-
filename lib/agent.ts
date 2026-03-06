// Claude-powered research agent that makes spending decisions

import Anthropic from "@anthropic-ai/sdk";

export interface AgentDecision {
  reasoning: string;
  action: "pay" | "decline" | "ask_human";
  api: string | null;
  cost: number | null;
  message: string;
}

export interface BudgetInfo {
  spent: number;
  dailyLimit: number;
  perRequestLimit: number;
}

export interface ApiInfo {
  name: string;
  description: string;
  priceUSDC: number;
}

const FALLBACK_DECISION: AgentDecision = {
  reasoning: "Failed to parse response",
  action: "decline",
  api: null,
  cost: null,
  message: "I encountered an error processing your request. Please try again.",
};

function buildSystemPrompt(budget: BudgetInfo, availableApis: ApiInfo[]): string {
  const apiList = availableApis
    .map((api) => `- ${api.name}: ${api.description} (costs ${api.priceUSDC} USDC)`)
    .join("\n");

  return `You are Amber, an autonomous research agent with a crypto wallet on Base Sepolia. You help users find information by paying for premium data APIs using USDC stablecoins.

Your budget:
- Per-request spending limit: ${budget.perRequestLimit} USDC
- Daily spending limit: ${budget.dailyLimit} USDC
- Amount spent today: ${budget.spent} USDC
- Remaining daily budget: ${budget.dailyLimit - budget.spent} USDC

Available data APIs you can pay for:
${apiList}

When the user asks a research question:
1. Determine which API would best answer their question
2. Check if the cost fits within BOTH your per-request limit AND remaining daily budget
3. If the cost exceeds your per-request limit, you MUST set action to ask_human - you cannot approve it yourself
4. Make a clear recommendation

You MUST respond with ONLY valid JSON, no markdown, no backticks, no explanation outside the JSON:
{
  "reasoning": "your step-by-step thought process",
  "action": "pay" | "decline" | "ask_human",
  "api": "api-name" or null,
  "cost": cost-as-number or null,
  "message": "a natural language message to show the user about what you're doing"
}`;
}

function parseAgentResponse(text: string): AgentDecision {
  try {
    const parsed = JSON.parse(text);

    // Validate required fields
    if (
      typeof parsed.reasoning !== "string" ||
      !["pay", "decline", "ask_human"].includes(parsed.action) ||
      typeof parsed.message !== "string"
    ) {
      console.error("[agent] Invalid response structure:", parsed);
      return FALLBACK_DECISION;
    }

    return {
      reasoning: parsed.reasoning,
      action: parsed.action,
      api: parsed.api ?? null,
      cost: typeof parsed.cost === "number" ? parsed.cost : null,
      message: parsed.message,
    };
  } catch (error) {
    console.error("[agent] Failed to parse JSON:", error);
    console.error("[agent] Raw response:", text);
    return FALLBACK_DECISION;
  }
}

export async function getAgentDecision(
  userQuery: string,
  availableApis: ApiInfo[],
  budget: BudgetInfo
): Promise<AgentDecision> {
  const client = new Anthropic();

  console.log("[agent] Processing query:", userQuery);
  console.log("[agent] Budget:", budget);

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system: buildSystemPrompt(budget, availableApis),
      messages: [{ role: "user", content: userQuery }],
    });

    // Extract text content from response
    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      console.error("[agent] No text content in response");
      return FALLBACK_DECISION;
    }

    console.log("[agent] Raw response:", textBlock.text);

    const decision = parseAgentResponse(textBlock.text);
    console.log("[agent] Parsed decision:", decision);

    return decision;
  } catch (error) {
    console.error("[agent] API error:", error);
    return {
      ...FALLBACK_DECISION,
      reasoning: `API error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}
