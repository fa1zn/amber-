import { NextResponse } from "next/server";
import { createWallet } from "@/lib/privy";

interface TestPrivyResponse {
  success: boolean;
  wallet?: {
    id: string;
    address: string;
  };
  error?: string;
}

export async function GET(): Promise<NextResponse<TestPrivyResponse>> {
  try {
    const wallet = await createWallet();

    return NextResponse.json({
      success: true,
      wallet: {
        id: wallet.id,
        address: wallet.address,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[test-privy] Error:", message);

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
