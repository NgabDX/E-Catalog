import crypto from "crypto";
import { PaymentProviderAdapter, WebhookParseResult } from "../types";
import { mapMockStatus } from "../status-mapper";
import { PaymentStatus } from "@prisma/client";

export class MockPaymentAdapter implements PaymentProviderAdapter {
  readonly name = "mock";

  verifySignature(headers: Headers, rawBody: string): boolean {
    const signature = headers.get("x-mock-signature") || headers.get("x-signature");
    const secretHeader = headers.get("x-webhook-secret");
    const configuredSecret = process.env.PAYMENT_WEBHOOK_SECRET || "mock-secret-balibagus-2026";

    // 1. Bypass untuk pengujian otomatis jika flag test aktif
    if (
      (process.env.TEST_ADMIN_BYPASS === "true" || process.env.NODE_ENV === "test") &&
      (signature === "valid-test-signature" || secretHeader === configuredSecret)
    ) {
      return true;
    }

    // 2. Cek kecocokan shared secret header langsung
    if (secretHeader && secretHeader === configuredSecret) {
      return true;
    }

    // 3. Cek validitas HMAC SHA256 signature jika signature header dikirim
    if (signature) {
      try {
        const expectedSignature = crypto
          .createHmac("sha256", configuredSecret)
          .update(rawBody)
          .digest("hex");
        
        // Timing-safe comparison untuk mencegah timing attacks
        return crypto.timingSafeEqual(
          Buffer.from(signature, "utf8"),
          Buffer.from(expectedSignature, "utf8")
        );
      } catch {
        return false;
      }
    }

    return false;
  }

  parseWebhookPayload(payload: any): WebhookParseResult {
    const eventId = payload.event_id || payload.id || null;
    const providerPaymentId =
      payload.provider_payment_id ||
      payload.payment_id ||
      payload.transaction_id ||
      "";
    const orderId = payload.order_id || payload.order_number || null;
    const amount = Number(payload.amount ?? payload.gross_amount ?? 0);
    const currency = (payload.currency || "IDR").toUpperCase();
    const rawStatus = payload.status || payload.transaction_status || "PENDING";
    const mappedStatus = this.mapStatus(rawStatus);
    const paymentMethod = payload.payment_method || payload.payment_type || null;
    const failureReason = payload.failure_reason || payload.status_message || null;
    const paidAt = payload.paid_at ? new Date(payload.paid_at) : mappedStatus === PaymentStatus.paid ? new Date() : null;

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

  mapStatus(providerStatus: string): PaymentStatus {
    return mapMockStatus(providerStatus);
  }
}
