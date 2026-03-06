import { NextRequest } from "next/server";
import { getPaymentRequirements, getDataResponse } from "@/lib/x402";

interface RouteParams {
  params: Promise<{ api: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<Response> {
  const { api } = await params;

  // Check if API exists
  const paymentReqs = getPaymentRequirements(api);
  if (!paymentReqs) {
    return Response.json(
      { error: "API not found", availableAPIs: ["funding-data", "market-analysis", "whale-dataset"] },
      { status: 404 }
    );
  }

  // Check for payment confirmation header
  const paymentConfirmed = request.headers.get("x-payment-confirmed");

  if (!paymentConfirmed) {
    // Return 402 Payment Required
    console.log(`[x402] Payment required for ${api}`);
    return Response.json(paymentReqs, { status: 402 });
  }

  // Payment confirmed - return data
  const data = getDataResponse(api);
  if (!data) {
    return Response.json({ error: "Data not available" }, { status: 500 });
  }

  console.log(`[x402] Returning data for ${api} (payment confirmed)`);
  return Response.json(data, { status: 200 });
}
