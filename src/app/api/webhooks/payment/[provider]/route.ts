import { NextRequest, NextResponse } from "next/server";
import { processWebhookEvent } from "@/lib/payments/webhook-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    const rawBody = await req.text();

    const result = await processWebhookEvent({
      provider,
      rawBody,
      headers: req.headers,
    });

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        isDuplicate: result.isDuplicate,
        status: result.status,
        paymentId: result.paymentId,
        orderId: result.orderId,
      },
      { status: result.statusCode }
    );
  } catch (error: any) {
    console.error("[Webhook Route Handler Error]:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal Server Error saat memproses webhook pembayaran.",
        error: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
