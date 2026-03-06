import { NextResponse } from "next/server";
import { getAgentDecision } from "@/lib/agent";
import { getAPIs } from "@/lib/x402";

export async function GET() {
  try {
    const decision = await getAgentDecision(
      "What are the latest AI startup funding rounds?",
      getAPIs(),
      { spent: 3.5, dailyLimit: 50, perRequestLimit: 5 }
    );

    return NextResponse.json({
      success: true,
      query: "What are the latest AI startup funding rounds?",
      budget: { spent: 3.5, dailyLimit: 50, perRequestLimit: 5 },
      decision,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[test-agent] Error:", message);

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
