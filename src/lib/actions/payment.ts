"use server";

import { prisma } from "@/lib/prisma/client";
import { Prisma, PaymentStatus } from "@prisma/client";
import { verifyAdminSession } from "./auth";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { formatRupiah } from "@/lib/utils";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {}
}

/**
 * Membuat Payment Link baru untuk pesanan tertentu (Admin only)
 * Aturan:
 * - Token unik kriptografis (64 karakter hex)
 * - Amount harus konsisten dengan order.total
 * - Link aktif sebelumnya untuk order yang sama otomatis dibatalkan/direplace
 */
export async function createPaymentLink(orderId: string, expiresInHours: number = 24) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true },
  });

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  if (order.status === "cancelled") {
    return {
      success: false,
      error: "Pesanan telah dibatalkan, tidak dapat membuat link pembayaran baru.",
    };
  }

  if (["paid", "processing", "shipped", "completed"].includes(order.status)) {
    return {
      success: false,
      error: "Pesanan ini sudah berstatus lunas / selesai. Link pembayaran tidak diperlukan.",
    };
  }

  // Batalkan link pembayaran aktif sebelumnya untuk pesanan ini agar tidak ada duplikasi link aktif
  await prisma.paymentLink.updateMany({
    where: {
      order_id: order.id,
      status: "active",
    },
    data: {
      status: "cancelled",
    },
  });

  // Generate cryptographically secure unguessable token
  const token = crypto.randomBytes(32).toString("hex");
  const expiredAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

  const paymentLink = await prisma.paymentLink.create({
    data: {
      order_id: order.id,
      token,
      amount: order.total,
      status: "active",
      created_by: auth.profile?.name || "Admin",
      expired_at: expiredAt,
    },
  });

  safeRevalidate(`/admin/orders/${order.id}`);

  return {
    success: true,
    token: paymentLink.token,
    paymentLink,
  };
}

/**
 * Membatalkan link pembayaran aktif (Admin only)
 */
export async function cancelPaymentLink(paymentLinkId: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const link = await prisma.paymentLink.findUnique({
    where: { id: paymentLinkId },
  });

  if (!link) {
    return { success: false, error: "Link pembayaran tidak ditemukan." };
  }

  await prisma.paymentLink.update({
    where: { id: paymentLinkId },
    data: { status: "cancelled" },
  });

  safeRevalidate(`/admin/orders/${link.order_id}`);

  return { success: true };
}

/**
 * Menghasilkan pesan dan tautan pengiriman ulang Payment Link via WhatsApp (Admin only)
 */
export async function resendPaymentLink(paymentLinkId: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const link = await prisma.paymentLink.findUnique({
    where: { id: paymentLinkId },
    include: {
      order: {
        include: { customer: true },
      },
    },
  });

  if (!link) {
    return { success: false, error: "Link pembayaran tidak ditemukan." };
  }

  // Validasi jika total order berubah
  if (link.amount !== link.order.total) {
    await prisma.paymentLink.update({
      where: { id: paymentLinkId },
      data: { status: "expired" },
    });
    return {
      success: false,
      error: "Total pesanan telah berubah setelah link dibuat. Silakan buat Payment Link baru.",
    };
  }

  // Validasi expired
  if (new Date() > new Date(link.expired_at) || link.status !== "active") {
    return {
      success: false,
      error: "Link pembayaran sudah tidak aktif atau kedaluwarsa. Silakan buat Payment Link baru.",
    };
  }

  const cleanPhone = (link.order.customer.whatsapp_number || "").replace(/[^0-9]/g, "");
  const waNumber = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone.startsWith("62")
    ? cleanPhone
    : "62" + cleanPhone;

  const expiryFormatted = new Date(link.expired_at).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const paymentUrl = `${appUrl}/pay/${link.token}`;

  const rawMessage = `Halo Kak ${link.order.customer.full_name}, berikut tautan pembayaran resmi pesanan dupa Anda di Bali Bagus:

Nomor Pesanan: #${link.order.order_number}
Total Pembayaran: ${formatRupiah(link.amount)}
Batas Waktu: ${expiryFormatted} WITA

Silakan buka tautan berikut untuk memilih metode pembayaran:
${paymentUrl}

Terima kasih atas kepercayaannya!`;

  const encodedMessage = encodeURIComponent(rawMessage);
  const whatsappUrl = waNumber ? `https://wa.me/${waNumber}?text=${encodedMessage}` : "";

  return {
    success: true,
    paymentLink: link,
    waNumber,
    paymentUrl,
    messageText: rawMessage,
    whatsappUrl,
    waMessage: encodedMessage,
  };
}

export type PaymentLinkValidationCode =
  | "VALID"
  | "NOT_FOUND"
  | "EXPIRED"
  | "LINK_CANCELLED"
  | "ORDER_CANCELLED"
  | "ALREADY_PAID"
  | "AMOUNT_MISMATCH";

export interface PaymentLinkValidationResult {
  found: boolean;
  valid: boolean;
  code: PaymentLinkValidationCode;
  errorMessage?: string;
  paymentLink?: any;
  order?: any;
}

/**
 * Mengambil dan memvalidasi link pembayaran berdasarkan token (Public customer action)
 */
export async function getPaymentLinkByToken(token: string): Promise<PaymentLinkValidationResult> {
  try {
    const link = await prisma.paymentLink.findUnique({
      where: { token },
      include: {
        order: {
          include: {
            customer: true,
            items: true,
          },
        },
      },
    });

    if (!link) {
      return {
        found: false,
        valid: false,
        code: "NOT_FOUND",
        errorMessage: "Link pembayaran tidak ditemukan atau URL tidak valid.",
      };
    }

    const { order } = link;

    // 1. Cek jika link telah dibatalkan secara manual oleh admin
    if (link.status === "cancelled") {
      return {
        found: true,
        valid: false,
        code: "LINK_CANCELLED",
        errorMessage: "Link pembayaran ini telah dibatalkan oleh admin. Silakan hubungi customer service kami.",
        paymentLink: link,
        order,
      };
    }

    // 2. Cek jika pesanan telah dibatalkan
    if (order.status === "cancelled") {
      return {
        found: true,
        valid: false,
        code: "ORDER_CANCELLED",
        errorMessage: `Pesanan #${order.order_number} telah dibatalkan (${order.cancellation_reason || "Dibatalkan"}). Link pembayaran tidak dapat digunakan.`,
        paymentLink: link,
        order,
      };
    }

    // 3. Cek jika pesanan sudah berstatus lunas / selesai
    if (["paid", "processing", "shipped", "completed"].includes(order.status) || link.status === "used") {
      return {
        found: true,
        valid: false,
        code: "ALREADY_PAID",
        errorMessage: `Pesanan #${order.order_number} sudah berhasil dibayar dan dikonfirmasi.`,
        paymentLink: link,
        order,
      };
    }

    // 4. Cek konsistensi total biaya (jika admin mengedit total order setelah link dibuat)
    if (order.total !== link.amount) {
      if (link.status === "active") {
        await prisma.paymentLink.update({
          where: { id: link.id },
          data: { status: "expired" },
        });
      }
      return {
        found: true,
        valid: false,
        code: "AMOUNT_MISMATCH",
        errorMessage: "Rincian biaya pesanan telah disesuaikan oleh admin toko setelah link ini dibuat. Mohon minta link pembayaran terbaru kepada admin.",
        paymentLink: link,
        order,
      };
    }

    // 5. Cek batas waktu (expired)
    const isPastExpiry = new Date() > new Date(link.expired_at);
    if (isPastExpiry || link.status === "expired") {
      if (link.status === "active") {
        await prisma.paymentLink.update({
          where: { id: link.id },
          data: { status: "expired" },
        });
      }
      return {
        found: true,
        valid: false,
        code: "EXPIRED",
        errorMessage: "Batas waktu pembayaran untuk link ini telah berakhir (kedaluwarsa). Silakan minta link baru kepada admin.",
        paymentLink: link,
        order,
      };
    }

    // Link valid dan siap dibayar
    return {
      found: true,
      valid: true,
      code: "VALID",
      paymentLink: link,
      order,
    };
  } catch (err) {
    return {
      found: false,
      valid: false,
      code: "NOT_FOUND",
      errorMessage: "Terjadi kesalahan saat memeriksa link pembayaran.",
    };
  }
}

/**
 * Memproses pembayaran dari halaman /pay/[token]
 * (Track A Payment Gateway Simulator / Sandbox)
 * Memverifikasi stok live, memperbarui status order ke paid, memotong stok secara atomik,
 * mencatat Payment record, dan mencatat OrderStatusHistory.
 */
export async function processPaymentLinkPayment(token: string, paymentMethod: string = "QRIS") {
  const check = await getPaymentLinkByToken(token);
  if (!check.valid || !check.paymentLink || !check.order) {
    return {
      success: false,
      error: check.errorMessage || "Link pembayaran tidak valid untuk diproses.",
    };
  }

  const { paymentLink, order } = check;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Verifikasi stok seluruh item pesanan
      for (const item of order.items) {
        if (item.variant_id) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variant_id },
          });

          if (!variant) {
            throw new Error(`Varian produk "${item.product_name_snapshot}" tidak ditemukan.`);
          }

          if (variant.stock < item.quantity) {
            throw new Error(
              `Stok varian "${item.variant_name_snapshot}" tidak mencukupi (Tersedia: ${variant.stock}, Dibutuhkan: ${item.quantity}).`
            );
          }

          // Potong stok varian
          await tx.productVariant.update({
            where: { id: item.variant_id },
            data: { stock: { decrement: item.quantity } },
          });

          // Catat audit mutasi inventori
          await tx.stockMovement.create({
            data: {
              product_id: item.product_id,
              variant_id: item.variant_id,
              order_id: order.id,
              type: "deduction",
              quantity: item.quantity,
              reason: `Pengurangan stok otomatis via Payment Link (#${order.order_number})`,
              created_by: "Payment Gateway",
            },
          });
        }
      }

      // 2. Buat Payment Record
      const providerPaymentId = `PG-SIM-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const paymentRecord = await tx.payment.create({
        data: {
          order_id: order.id,
          provider: "payment_link_gateway",
          provider_payment_id: providerPaymentId,
          payment_method: paymentMethod,
          amount: paymentLink.amount,
          currency: "IDR",
          status: "paid",
          paid_at: new Date(),
        },
      });

      // 3. Update status PaymentLink menjadi used
      await tx.paymentLink.update({
        where: { id: paymentLink.id },
        data: { status: "used" },
      });

      // 4. Update status Order menjadi paid
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "paid",
          payment_method: `PAYMENT_LINK (${paymentMethod})`,
          payment_reference: providerPaymentId,
          payment_note: `Dibayar melalui Payment Link resmi Bali Bagus (Metode: ${paymentMethod})`,
          payment_verified_at: new Date(),
          payment_verified_by: "System Payment Gateway",
        },
      });

      // 5. Catat OrderStatusHistory
      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: "pending",
          to_status: "paid",
          note: `Pembayaran berhasil terverifikasi via Payment Link (Ref: ${providerPaymentId}, Metode: ${paymentMethod}).`,
          created_by: "Payment Gateway",
        },
      });

      return {
        order: updatedOrder,
        payment: paymentRecord,
      };
    });

    safeRevalidate(`/admin/orders/${order.id}`);
    safeRevalidate(`/pay/${token}`);
    safeRevalidate(`/account/orders/${order.id}`);

    return {
      success: true,
      orderNumber: result.order.order_number,
      paymentId: result.payment.provider_payment_id,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Gagal memproses transaksi pembayaran.",
    };
  }
}

export interface GetAdminPaymentsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface AdminPaymentsResult {
  success: boolean;
  error?: string;
  data: any[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  metrics: {
    totalRevenue: number;
    paidCount: number;
    pendingCount: number;
    needsReviewCount: number;
  };
}

/**
 * Mengambil daftar seluruh riwayat pembayaran untuk Admin Payment Dashboard
 * Mendukung filter status, pencarian nomor pesanan/customer, dan paginasi
 */
export async function getAdminPaymentsList(
  params: GetAdminPaymentsParams = {}
): Promise<AdminPaymentsResult> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return {
      success: false,
      error: "Akses ditolak. Silakan login sebagai admin.",
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      metrics: {
        totalRevenue: 0,
        paidCount: 0,
        pendingCount: 0,
        needsReviewCount: 0,
      },
    };
  }

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const where: Prisma.PaymentWhereInput = {};

  // Filter Status
  if (params.status && params.status !== "all") {
    if (Object.values(PaymentStatus).includes(params.status as PaymentStatus)) {
      where.status = params.status as PaymentStatus;
    }
  }

  // Filter Pencarian (order_number, customer name, customer email, provider_payment_id)
  if (params.search && params.search.trim() !== "") {
    const term = params.search.trim();
    where.OR = [
      { order: { order_number: { contains: term, mode: "insensitive" } } },
      { order: { customer: { full_name: { contains: term, mode: "insensitive" } } } },
      { order: { customer: { email: { contains: term, mode: "insensitive" } } } },
      { provider_payment_id: { contains: term, mode: "insensitive" } },
    ];
  }

  try {
    const [payments, total, revenueAggregate, statusCounts] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
        include: {
          order: {
            include: {
              customer: true,
            },
          },
        },
      }),
      prisma.payment.count({ where }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.paid },
        _sum: { amount: true },
      }),
      prisma.payment.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
    ]);

    const paidGroup = statusCounts.find((s) => s.status === PaymentStatus.paid);
    const pendingGroup = statusCounts.find((s) => s.status === PaymentStatus.pending_payment);
    const reviewGroup = statusCounts.find((s) => s.status === PaymentStatus.needs_review);

    const totalRevenue = revenueAggregate._sum.amount || 0;
    const paidCount = paidGroup?._count.id || 0;
    const pendingCount = pendingGroup?._count.id || 0;
    const needsReviewCount = reviewGroup?._count.id || 0;

    return {
      success: true,
      data: payments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      metrics: {
        totalRevenue,
        paidCount,
        pendingCount,
        needsReviewCount,
      },
    };
  } catch (err: any) {
    console.error("[getAdminPaymentsList Error]:", err);
    return {
      success: false,
      error: err?.message || "Gagal mengambil daftar pembayaran.",
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      metrics: {
        totalRevenue: 0,
        paidCount: 0,
        pendingCount: 0,
        needsReviewCount: 0,
      },
    };
  }
}

