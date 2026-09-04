import { PaymentStatus } from "@prisma/client";

/**
 * Pemetaan Status Terpusat untuk Seluruh Provider Payment Gateway
 * Memastikan semua status dari provider eksternal dinormalisasi ke PaymentStatus internal yang konsisten.
 */

export function mapMockStatus(status: string): PaymentStatus {
  const s = (status || "").trim().toUpperCase();
  switch (s) {
    case "PAID":
    case "SETTLEMENT":
    case "SUCCESS":
    case "COMPLETED":
      return PaymentStatus.paid;
    case "PENDING":
    case "PENDING_PAYMENT":
    case "UNPAID":
      return PaymentStatus.pending_payment;
    case "EXPIRED":
      return PaymentStatus.expired;
    case "FAILED":
    case "DENIED":
      return PaymentStatus.failed;
    case "CANCELLED":
    case "CANCELED":
      return PaymentStatus.cancelled;
    case "REFUNDED":
      return PaymentStatus.refunded;
    case "PARTIALLY_REFUNDED":
      return PaymentStatus.partially_refunded;
    case "NEEDS_REVIEW":
    case "CHALLENGE":
      return PaymentStatus.needs_review;
    default:
      return PaymentStatus.needs_review;
  }
}

export function mapMidtransStatus(transactionStatus: string, fraudStatus?: string): PaymentStatus {
  const ts = (transactionStatus || "").trim().toLowerCase();
  const fs = (fraudStatus || "").trim().toLowerCase();

  switch (ts) {
    case "capture":
      if (fs === "challenge") return PaymentStatus.needs_review;
      return PaymentStatus.paid;
    case "settlement":
      return PaymentStatus.paid;
    case "pending":
      return PaymentStatus.pending_payment;
    case "deny":
      return PaymentStatus.failed;
    case "expire":
      return PaymentStatus.expired;
    case "cancel":
      return PaymentStatus.cancelled;
    case "refund":
      return PaymentStatus.refunded;
    case "partial_refund":
      return PaymentStatus.partially_refunded;
    default:
      return PaymentStatus.needs_review;
  }
}

export function mapXenditStatus(status: string): PaymentStatus {
  const s = (status || "").trim().toUpperCase();
  switch (s) {
    case "PAID":
    case "SETTLED":
    case "COMPLETED":
      return PaymentStatus.paid;
    case "PENDING":
      return PaymentStatus.pending_payment;
    case "EXPIRED":
      return PaymentStatus.expired;
    case "FAILED":
      return PaymentStatus.failed;
    default:
      return PaymentStatus.needs_review;
  }
}
