import { PaymentStatus } from "@prisma/client";

export interface WebhookParseResult {
  /** ID event unik dari provider jika ada (untuk idempotensi) */
  eventId?: string | null;
  /** ID pembayaran/transaksi unik dari provider */
  providerPaymentId: string;
  /** Nomor order atau ID order dari sistem kita jika disertakan dalam payload */
  orderId?: string | null;
  /** Total nominal pembayaran yang dibayar customer */
  amount: number;
  /** Mata uang (default IDR) */
  currency: string;
  /** Status internal yang sudah di-mapping dari status provider */
  mappedStatus: PaymentStatus;
  /** Status asli mentah dari provider */
  rawStatus: string;
  /** Metode pembayaran (misal: "qris", "bank_transfer", "bca_va") */
  paymentMethod?: string | null;
  /** Alasan kegagalan jika ada */
  failureReason?: string | null;
  /** Waktu pembayaran berhasil jika ada */
  paidAt?: Date | null;
}

export interface PaymentProviderAdapter {
  /** Nama unik provider (misal: "mock", "midtrans", "xendit") */
  readonly name: string;

  /**
   * Verifikasi tanda tangan / secret key dari header HTTP request
   */
  verifySignature(headers: Headers, rawBody: string): Promise<boolean> | boolean;

  /**
   * Parse raw payload menjadi struktur WebhookParseResult yang seragam
   */
  parseWebhookPayload(payload: any, headers?: Headers): WebhookParseResult;

  /**
   * Mapping status provider menjadi PaymentStatus internal sistem
   */
  mapStatus(providerStatus: string, additionalData?: any): PaymentStatus;
}

export interface WebhookProcessResult {
  success: boolean;
  statusCode: number;
  message: string;
  paymentId?: string;
  orderId?: string;
  status?: PaymentStatus;
  isDuplicate?: boolean;
  error?: string;
}
