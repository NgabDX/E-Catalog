import crypto from "crypto";
import { PaymentProviderAdapter, WebhookParseResult } from "../types";
import { mapMidtransStatus } from "../status-mapper";
import { PaymentStatus } from "@prisma/client";

export class MidtransPaymentAdapter implements PaymentProviderAdapter {
  readonly name = "midtrans";

  verifySignature(headers: Headers, rawBody: string): boolean {
    const serverKey = process.env.MIDTRANS_SERVER_KEY || process.env.PAYMENT_WEBHOOK_SECRET || "midtrans-server-key-dev";

    // Bypass untuk automated testing
    if (
      process.env.TEST_ADMIN_BYPASS === "true" &&
      headers.get("x-mock-signature") === "valid-test-signature"
    ) {
      return true;
    }

    try {
      const body = JSON.parse(rawBody);
      const { order_id, status_code, gross_amount, signature_key } = body;

      if (!order_id || !status_code || !gross_amount || !signature_key) {
        return false;
      }

      const input = `${order_id}${status_code}${gross_amount}${serverKey}`;
      const expectedSignature = crypto.createHash("sha512").update(input).digest("hex");

      return signature_key.toLowerCase() === expectedSignature.toLowerCase();
    } catch {
      return false;
    }
  }

  parseWebhookPayload(payload: any): WebhookParseResult {
    const eventId = payload.transaction_id || payload.id || null;
    const providerPaymentId = payload.transaction_id || "";
    const orderId = payload.order_id || null;
    const amount = parseFloat(payload.gross_amount || 0);
    const currency = (payload.currency || "IDR").toUpperCase();
    const rawStatus = payload.transaction_status || "pending";
    const mappedStatus = this.mapStatus(rawStatus, payload.fraud_status);
    const paymentMethod = payload.payment_type || null;
    const failureReason = payload.status_message || null;
    const paidAt =
      payload.settlement_time
        ? new Date(payload.settlement_time)
        : mappedStatus === PaymentStatus.paid
        ? new Date()
        : null;

    return {
      eventId,
      providerPaymentId,
      orderId,
      amount,
      currency,
      mappedStatus,
      rawStatus,
      paymentMethod,
      failureReason,
      paidAt,
    };
  }

  mapStatus(providerStatus: string, additionalData?: any): PaymentStatus {
    return mapMidtransStatus(providerStatus, additionalData);
  }
}
