import { prisma } from "@/lib/prisma/client";
import { getPaymentAdapter } from "./adapters";
import { WebhookProcessResult, WebhookParseResult } from "./types";
import { PaymentStatus } from "@prisma/client";

export interface ProcessWebhookOptions {
  provider: string;
  rawBody: string;
  headers: Headers;
}

/**
 * Memproses callback Webhook Payment Gateway secara aman, idempoten, dan atomik.
 */
export async function processWebhookEvent({
  provider,
  rawBody,
  headers,
}: ProcessWebhookOptions): Promise<WebhookProcessResult> {
  const providerKey = (provider || "").trim().toLowerCase();
  const adapter = getPaymentAdapter(providerKey);

  // 1. Validasi Keberadaan Adapter Provider
  if (!adapter) {
    console.warn(`[Webhook] Provider tidak didukung: "${provider}"`);
    return {
      success: false,
      statusCode: 400,
      message: `Provider pembayaran "${provider}" tidak didukung.`,
    };
  }

  // 2. Parse Raw JSON Payload
  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch (err) {
    console.error(`[Webhook] Gagal parsing raw body JSON dari provider ${providerKey}:`, err);
    return {
      success: false,
      statusCode: 400,
      message: "Format payload JSON tidak valid.",
    };
  }

  // 3. Ekstraksi Data Awal untuk Logging
  let parsed: WebhookParseResult;
  try {
    parsed = adapter.parseWebhookPayload(payload, headers);
  } catch (err: any) {
    console.error(`[Webhook] Error parsing data via adapter ${providerKey}:`, err);
    return {
      success: false,
      statusCode: 400,
      message: `Gagal membaca format payload webhook: ${err?.message || "Unknown error"}`,
    };
  }

  // 4. Catat Raw Payload ke PaymentWebhookEvent untuk Audit Trail Permanen
  let webhookEventRecord: any = null;
  try {
    // Sanitasi data kartu jika ada dalam payload mentah sebelum disimpan
    const sanitizedPayload = sanitizeRawPayload(payload);

    webhookEventRecord = await prisma.paymentWebhookEvent.create({
      data: {
        provider: providerKey,
        event_id: parsed.eventId || null,
        provider_payment_id: parsed.providerPaymentId || null,
        raw_payload: sanitizedPayload,
        processed: false,
      },
    });
  } catch (dbErr) {
    console.error("[Webhook] Gagal mencatat event ke PaymentWebhookEvent:", dbErr);
  }

  // 5. Verifikasi Signature / Secret Key
  const isSignatureValid = await adapter.verifySignature(headers, rawBody);
  if (!isSignatureValid) {
    console.warn(`[Webhook] Signature tidak valid untuk provider ${providerKey}`);
    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: {
          error_message: "Signature atau security token tidak valid / ditolak.",
        },
      });
    }
    return {
      success: false,
      statusCode: 401,
      message: "Tanda tangan digital (signature) atau token keamanan tidak valid.",
    };
  }

  // 6. Validasi Keberadaan Identifikasi Transaksi
  if (!parsed.providerPaymentId && !parsed.orderId) {
    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: { error_message: "Missing provider_payment_id and order_id in payload." },
      });
    }
    return {
      success: false,
      statusCode: 400,
      message: "Payload webhook tidak menyertakan ID transaksi ataupun referensi order.",
    };
  }

  // 7. Cari Record Payment di Database
  let payment = null;
  if (parsed.providerPaymentId) {
    payment = await prisma.payment.findFirst({
      where: { provider_payment_id: parsed.providerPaymentId },
      include: {
        order: {
          include: {
            items: true,
            payment_links: true,
          },
        },
      },
    });
  }

  // Fallback pencarian via orderId jika provider_payment_id belum terikat di Payment
  if (!payment && parsed.orderId) {
    payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { order_id: parsed.orderId },
          { order: { order_number: parsed.orderId } },
        ],
      },
      orderBy: { created_at: "desc" },
      include: {
        order: {
          include: {
            items: true,
            payment_links: true,
          },
        },
      },
    });
  }

  if (!payment) {
    console.warn(`[Webhook] Transaksi Payment tidak ditemukan (provider_payment_id: ${parsed.providerPaymentId}, order_id: ${parsed.orderId})`);
    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: {
          error_message: `Record Payment tidak ditemukan untuk provider_payment_id=${parsed.providerPaymentId}, order_id=${parsed.orderId}`,
        },
      });
    }
    return {
      success: false,
      statusCode: 404,
      message: "Data transaksi pembayaran tidak ditemukan dalam sistem kami.",
    };
  }

  const { order } = payment;

  // 8. Pengecekan Idempotensi (Mencegah Pemrosesan Ganda)
  // a. Jika event_id sudah pernah diproses sebelumnya
  if (parsed.eventId) {
    const existingProcessedEvent = await prisma.paymentWebhookEvent.findFirst({
      where: {
        provider: providerKey,
        event_id: parsed.eventId,
        processed: true,
        NOT: { id: webhookEventRecord?.id },
      },
    });

    if (existingProcessedEvent) {
      if (webhookEventRecord?.id) {
        await prisma.paymentWebhookEvent.update({
          where: { id: webhookEventRecord.id },
          data: {
            processed: true,
            processed_at: new Date(),
            error_message: `Duplicate event id ${parsed.eventId} (idempotent skipped)`,
          },
        });
      }
      return {
        success: true,
        statusCode: 200,
        isDuplicate: true,
        message: "Event webhook ini sudah pernah diproses sebelumnya (Idempotent).",
        paymentId: payment.id,
        orderId: order.id,
        status: payment.status,
      };
    }
  }

  // b. Jika transaksi sudah berstatus terminal yang sama (misal sudah paid)
  if (payment.status === PaymentStatus.paid && parsed.mappedStatus === PaymentStatus.paid) {
    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: {
          processed: true,
          processed_at: new Date(),
        },
      });
    }
    return {
      success: true,
      statusCode: 200,
      isDuplicate: true,
      message: "Status pembayaran sudah berstatus lunas (Idempotent).",
      paymentId: payment.id,
      orderId: order.id,
      status: payment.status,
    };
  }

  // 9. Validasi Amount & Currency (Pengecekan Kecocokan Nominal)
  const expectedAmount = payment.amount;
  const receivedAmount = parsed.amount;
  const isAmountMismatch = Math.abs(expectedAmount - receivedAmount) > 0.01;

  if (isAmountMismatch) {
    const reason = `Nominal tidak cocok: diharapkan Rp ${expectedAmount.toLocaleString("id-ID")}, diterima Rp ${receivedAmount.toLocaleString("id-ID")}.`;
    console.warn(`[Webhook Flagged] ${reason} (Payment ID: ${payment.id})`);

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.needs_review,
        failure_reason: reason,
        updated_at: new Date(),
      },
    });

    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: {
          processed: true,
          processed_at: new Date(),
          error_message: reason,
        },
      });
    }

    return {
      success: false,
      statusCode: 422,
      status: PaymentStatus.needs_review,
      paymentId: payment.id,
      orderId: order.id,
      message: reason,
    };
  }

  // 10. Eksekusi Perubahan Status via Database Transaction
  try {
    await prisma.$transaction(async (tx) => {
      // Skenario A: Pembayaran Berhasil (Status: PAID)
      if (parsed.mappedStatus === PaymentStatus.paid) {
        const paidAtDate = parsed.paidAt || new Date();
        const effectiveMethod = parsed.paymentMethod || payment.payment_method || "Online Payment";

        // 1. Update Payment record
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.paid,
            paid_at: paidAtDate,
            payment_method: effectiveMethod,
            provider_payment_id: parsed.providerPaymentId || payment.provider_payment_id,
            updated_at: new Date(),
          },
        });

        // 2. Jika order belum berstatus lunas, kurangi stok dan ubah status order
        if (order.status !== "paid" && order.status !== "completed") {
          // Periksa ketersediaan stok produk & lakukan pengurangan stok
          for (const item of order.items) {
            if (item.variant_id) {
              const liveVariant = await tx.productVariant.findUnique({
                where: { id: item.variant_id },
              });

              if (!liveVariant || liveVariant.stock < item.quantity) {
                throw new Error(
                  `Stok produk "${item.product_name_snapshot}" tidak mencukupi untuk memenuhi pesanan.`
                );
              }

              const updatedVariant = await tx.productVariant.update({
                where: { id: item.variant_id },
                data: { stock: { decrement: item.quantity } },
              });

              if (updatedVariant.stock < 0) {
                throw new Error(
                  `Stok produk "${item.product_name_snapshot}" habis saat konfirmasi webhook.`
                );
              }

              // Catat riwayat pergerakan stok
              await tx.stockMovement.create({
                data: {
                  product_id: item.product_id,
                  variant_id: item.variant_id,
                  order_id: order.id,
                  type: "deduction",
                  quantity: item.quantity,
                  reason: `Pengurangan stok otomatis via Webhook ${providerKey.toUpperCase()} (#${order.order_number})`,
                  created_by: `Webhook ${providerKey.toUpperCase()}`,
                },
              });
            }
          }

          // Update data Order menjadi paid
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: "paid",
              payment_method: `WEBHOOK_${providerKey.toUpperCase()} (${effectiveMethod})`,
              payment_reference: parsed.providerPaymentId || payment.provider_payment_id,
              payment_verified_at: paidAtDate,
              payment_verified_by: `System Webhook (${providerKey})`,
              updated_at: new Date(),
            },
          });

          // Catat OrderStatusHistory
          await tx.orderStatusHistory.create({
            data: {
              order_id: order.id,
              from_status: order.status,
              to_status: "paid",
              note: `Pembayaran lunas terverifikasi otomatis via Webhook ${providerKey.toUpperCase()} (Ref: ${parsed.providerPaymentId || payment.provider_payment_id}, Metode: ${effectiveMethod}).`,
              created_by: `Webhook ${providerKey.toUpperCase()}`,
            },
          });
        }

        // 3. Jika terdapat PaymentLink aktif terkait, ubah status menjadi used
        await tx.paymentLink.updateMany({
          where: {
            order_id: order.id,
            status: "active",
          },
          data: {
            status: "used",
          },
        });
      }

      // Skenario B: Pembayaran Gagal / Kedaluwarsa / Dibatalkan
      else if (
        ([
          PaymentStatus.failed,
          PaymentStatus.expired,
          PaymentStatus.cancelled,
          PaymentStatus.needs_review,
          PaymentStatus.refunded,
          PaymentStatus.partially_refunded,
        ] as PaymentStatus[]).includes(parsed.mappedStatus)
      ) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: parsed.mappedStatus,
            failure_reason: parsed.failureReason || `Pembayaran dinyatakan ${parsed.mappedStatus} oleh provider ${providerKey}`,
            updated_at: new Date(),
          },
        });

        // JANGAN ubah order menjadi paid
        // Catat catatan riwayat status jika order masih pending
        if (order.status === "pending") {
          await tx.orderStatusHistory.create({
            data: {
              order_id: order.id,
              from_status: order.status,
              to_status: order.status,
              note: `Pemberitahuan Webhook: Pembayaran berstatus ${parsed.mappedStatus} (${parsed.failureReason || "Tidak ada rincian"}).`,
              created_by: `Webhook ${providerKey.toUpperCase()}`,
            },
          });
        }
      }

      // Tandai Webhook Event telah sukses diproses
      if (webhookEventRecord?.id) {
        await tx.paymentWebhookEvent.update({
          where: { id: webhookEventRecord.id },
          data: {
            processed: true,
            processed_at: new Date(),
            provider_payment_id: parsed.providerPaymentId || payment.provider_payment_id,
          },
        });
      }
    });

    return {
      success: true,
      statusCode: 200,
      paymentId: payment.id,
      orderId: order.id,
      status: parsed.mappedStatus,
      message: `Webhook ${providerKey} berhasil diproses dengan status: ${parsed.mappedStatus}.`,
    };
  } catch (txErr: any) {
    console.error(`[Webhook] Error dalam transaksi database untuk ${providerKey}:`, txErr);

    if (webhookEventRecord?.id) {
      await prisma.paymentWebhookEvent.update({
        where: { id: webhookEventRecord.id },
        data: {
          error_message: `Database transaction error: ${txErr?.message || "Unknown error"}`,
        },
      });
    }

    return {
      success: false,
      statusCode: 500,
      message: `Terjadi kesalahan saat memproses data pembayaran: ${txErr?.message || "Internal server error"}`,
    };
  }
}

/**
 * Memfilter parameter sensitif seperti nomor kartu penuh dan cvv
 */
function sanitizeRawPayload(payload: any): any {
  if (!payload || typeof payload !== "object") return payload;

  const clone = Array.isArray(payload) ? [...payload] : { ...payload };

  for (const key of Object.keys(clone)) {
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes("card_number") ||
      lowerKey.includes("cvv") ||
      lowerKey.includes("pan")
    ) {
      // Masking nomor kartu hanya simpan 4 digit terakhir
      const val = String(clone[key]);
      clone[key] = val.length > 4 ? `**** **** **** ${val.slice(-4)}` : "***";
    } else if (typeof clone[key] === "object") {
      clone[key] = sanitizeRawPayload(clone[key]);
    }
  }

  return clone;
}
