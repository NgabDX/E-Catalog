"use server";

import { prisma } from "@/lib/prisma/client";
import { getCurrentCustomer, verifyAdminSession } from "./auth";
import {
  adminCreateOrderSchema,
  AdminCreateOrderInput,
  manualPaymentSchema,
  ManualPaymentSchemaInput,
  cancelOrderSchema,
  CancelOrderSchemaInput,
  updateOrderStatusSchema,
  UpdateOrderStatusSchemaInput,
  updatePendingOrderSchema,
  UpdatePendingOrderSchemaInput,
  addAdminNoteSchema,
} from "@/lib/validators/customer";
import { ReorderValidationResult, ReorderItemStatus } from "@/types/fase2";
import {
  AdminOrderFilterParams,
  PaginatedAdminOrdersResult,
} from "@/types/fase3";
import { OrderStatus } from "@prisma/client";
import { isValidStatusTransition, getStatusTransitionErrorMessage } from "@/lib/utils/orderStatus";
import { revalidatePath } from "next/cache";
import { trackEvent } from "./analytics";

/**
 * Generator nomor pesanan unik format: DHAD-YYYY-0001
 */
export async function generateOrderNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `DHAD-${currentYear}-`;

  // Hitung jumlah order tahun ini
  const count = await prisma.order.count({
    where: {
      order_number: {
        startsWith: prefix,
      },
    },
  });

  const nextSeq = (count + 1).toString().padStart(4, "0");
  const candidate = `${prefix}${nextSeq}`;

  // Pastikan collision safe
  const existing = await prisma.order.findUnique({
    where: { order_number: candidate },
  });

  if (!existing) {
    return candidate;
  }

  // Fallback random hash jika ada tabrakan
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${randomSuffix}`;
}

/**
 * Mendapatkan daftar riwayat pesanan milik customer yang sedang login
 */
export async function getCustomerOrders() {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  const orders = await prisma.order.findMany({
    where: { customer_id: auth.profile.id },
    orderBy: { created_at: "desc" },
    include: {
      items: true,
    },
  });

  // Pastikan catatan admin internal tidak dikirim ke customer
  return orders.map(({ admin_note, ...rest }) => rest);
}

/**
 * Mendapatkan detail pesanan milik customer dengan proteksi kepemilikan (ownership)
 */
export async function getCustomerOrderDetail(id: string) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  const order = await prisma.order.findFirst({
    where: {
      id,
      customer_id: auth.profile.id,
    },
    include: {
      customer: true,
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
    },
  });

  if (!order) return null;

  // Pastikan catatan admin internal tidak dikirim ke customer
  const { admin_note, ...safeOrder } = order;
  return safeOrder;
}

/**
 * Validasi Reorder / Pesan Ulang
 * Memeriksa ketersediaan produk live, varian live, kecukupan stok, dan perubahan harga
 */
export async function getReorderData(orderId: string): Promise<ReorderValidationResult | null> {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      customer_id: auth.profile.id,
    },
    include: {
      customer: true,
      items: true,
    },
  });

  if (!order) {
    return null;
  }

  // Pesanan yang dibatalkan tidak bisa direorder
  if (order.status === "cancelled") {
    return {
      order_id: order.id,
      order_number: order.order_number,
      customer_name: order.customer.full_name,
      eligible_to_reorder: false,
      reason: "Pesanan yang telah dibatalkan tidak dapat dipesan ulang.",
      available_items: [],
      insufficient_stock_items: [],
      unavailable_items: [],
      has_price_change: false,
    };
  }

  const available_items: ReorderItemStatus[] = [];
  const insufficient_stock_items: ReorderItemStatus[] = [];
  const unavailable_items: ReorderItemStatus[] = [];
  let has_price_change = false;

  for (const item of order.items) {
    let isProductActive = false;
    let isVariantActive = false;
    let currentStock = 0;
    let currentPrice = item.price_snapshot;
    let categoryIdToFindAlternatives: string | null = null;
    let alternativeProducts: Array<{
      id: string;
      name: string;
      slug: string;
      minPrice: number;
      category_name: string;
    }> = [];

    if (item.product_id) {
      const liveProduct = await prisma.product.findUnique({
        where: { id: item.product_id },
        include: {
          category: true,
          variants: true,
        },
      });

      if (liveProduct) {
        categoryIdToFindAlternatives = liveProduct.category_id;
        if (liveProduct.is_active && liveProduct.category.is_active) {
          isProductActive = true;
          if (item.variant_id) {
            const liveVariant = liveProduct.variants.find((v) => v.id === item.variant_id);
            if (liveVariant && liveVariant.is_active) {
              isVariantActive = true;
              currentStock = liveVariant.stock;
              currentPrice = liveVariant.price;
            }
          }
        }
      }
    }

    const isAvailable = isProductActive && isVariantActive;
    const isStockSufficient = isAvailable && currentStock >= item.quantity;
    const priceChanged = isAvailable && currentPrice !== item.price_snapshot;
    if (priceChanged) has_price_change = true;

    // Tentukan status item: available, insufficient_stock, unavailable
    let itemCategory: "available" | "insufficient_stock" | "unavailable" = "unavailable";
    if (isAvailable) {
      if (isStockSufficient) {
        itemCategory = "available";
      } else if (currentStock > 0) {
        itemCategory = "insufficient_stock";
      } else {
        itemCategory = "unavailable";
      }
    } else {
      itemCategory = "unavailable";
    }

    // Jika produk tidak tersedia atau stok kurang, cari maksimal 3 rekomendasi alternatif dari kategori yang sama
    if (itemCategory !== "available" && categoryIdToFindAlternatives) {
      const alts = await prisma.product.findMany({
        where: {
          category_id: categoryIdToFindAlternatives,
          is_active: true,
          id: item.product_id ? { not: item.product_id } : undefined,
        },
        take: 6,
        include: {
          category: true,
          variants: { where: { is_active: true } },
        },
      });

      alternativeProducts = alts
        .filter((p) => p.variants.some((v) => v.stock > 0))
        .slice(0, 3)
        .map((p) => {
          const prices = p.variants.map((v) => v.price).filter((pr) => pr > 0);
          return {
            id: p.id,
            name: p.name,
            slug: p.slug,
            minPrice: prices.length > 0 ? Math.min(...prices) : 0,
            category_name: p.category.name,
          };
        });
    }

    const itemStatus: ReorderItemStatus = {
      product_id: item.product_id,
      variant_id: item.variant_id,
      original_name: item.product_name_snapshot,
      original_variant: item.variant_name_snapshot,
      original_price: item.price_snapshot,
      original_quantity: item.quantity,
      current_price: currentPrice,
      current_stock: currentStock,
      is_available: isAvailable,
      is_stock_sufficient: isStockSufficient,
      price_changed: priceChanged,
      status: itemCategory,
      alternative_products: alternativeProducts,
    };

    if (itemCategory === "available") {
      available_items.push(itemStatus);
    } else if (itemCategory === "insufficient_stock") {
      insufficient_stock_items.push(itemStatus);
    } else {
      unavailable_items.push(itemStatus);
    }
  }

  const eligible = available_items.length > 0;

  return {
    order_id: order.id,
    order_number: order.order_number,
    customer_name: order.customer.full_name,
    eligible_to_reorder: eligible,
    reason: !eligible ? "Semua produk dalam pesanan ini saat ini sedang tidak tersedia atau stok habis." : undefined,
    available_items,
    insufficient_stock_items,
    unavailable_items,
    has_price_change,
  };
}

// ==========================================
// ADMIN ORDER MANAGEMENT (FASE 3: WORKFLOW, STOK & AUDIT TRAIL)
// ==========================================

export async function getAdminCustomers(query?: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  const where: any = { role: "customer" };
  if (query && query.trim() !== "") {
    where.OR = [
      { full_name: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { whatsapp_number: { contains: query, mode: "insensitive" } },
    ];
  }

  return await prisma.profile.findMany({
    where,
    orderBy: { created_at: "desc" },
    include: {
      _count: {
        select: { orders: true },
      },
      addresses: {
        where: { is_active: true },
      },
    },
  });
}

export async function getAdminCustomerDetail(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  return await prisma.profile.findUnique({
    where: { id },
    include: {
      addresses: {
        where: { is_active: true },
        orderBy: { is_primary: "desc" },
      },
      orders: {
        orderBy: { created_at: "desc" },
        include: {
          items: true,
        },
      },
    },
  });
}

/**
 * Mengambil daftar pesanan admin dengan filter status, tanggal, multi-search, sorting, dan pagination
 */
export async function getAdminOrders(
  params?: AdminOrderFilterParams
): Promise<PaginatedAdminOrdersResult> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  const page = Math.max(1, parseInt(String(params?.page || 1), 10));
  const limit = Math.max(1, Math.min(100, parseInt(String(params?.limit || 10), 10)));
  const skip = (page - 1) * limit;

  const where: any = {};

  // Filter status
  if (params?.status && params.status !== "all") {
    where.status = params.status as OrderStatus;
  }

  // Filter multi-field search (order_number, full_name, email, whatsapp)
  if (params?.q && params.q.trim() !== "") {
    const qTrim = params.q.trim();
    where.OR = [
      { order_number: { contains: qTrim, mode: "insensitive" } },
      { customer: { full_name: { contains: qTrim, mode: "insensitive" } } },
      { customer: { email: { contains: qTrim, mode: "insensitive" } } },
      { customer: { whatsapp_number: { contains: qTrim, mode: "insensitive" } } },
    ];
  }

  // Filter rentang tanggal
  if (params?.startDate || params?.endDate) {
    where.created_at = {};
    if (params.startDate) {
      where.created_at.gte = new Date(`${params.startDate}T00:00:00.000Z`);
    }
    if (params.endDate) {
      where.created_at.lte = new Date(`${params.endDate}T23:59:59.999Z`);
    }
  }

  // Sorting
  let orderBy: any = { created_at: "desc" };
  if (params?.sortBy === "oldest") {
    orderBy = { created_at: "asc" };
  } else if (params?.sortBy === "total_high") {
    orderBy = { total: "desc" };
  } else if (params?.sortBy === "total_low") {
    orderBy = { total: "asc" };
  }

  try {
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          customer: true,
          items: true,
        },
      }),
    ]);

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  } catch {
    return {
      orders: [],
      total: 0,
      page: 1,
      limit,
      totalPages: 1,
    };
  }
}


/**
 * Detail pesanan lengkap untuk admin, menyertakan riwayat status dan mutasi stok
 */
export async function getAdminOrderDetail(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  return await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
      status_histories: {
        orderBy: { created_at: "desc" },
      },
      stock_movements: {
        orderBy: { created_at: "desc" },
      },
      payment_links: {
        orderBy: { created_at: "desc" },
      },
      payments: {
        orderBy: { created_at: "desc" },
      },
    },
  });
}

/**
 * Membuat pesanan baru untuk customer oleh admin (dengan inisialisasi status history & stock impact jika langsung paid)
 */
export async function createOrderForCustomer(input: AdminCreateOrderInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = adminCreateOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input pesanan tidak valid" };
  }

  const { items, address, ...orderData } = parsed.data;

  try {
    // Validasi stok jika pesanan dicatat langsung lunas (status paid)
    if (orderData.status === "paid") {
      for (const it of items) {
        const liveVariant = await prisma.productVariant.findUnique({
          where: { id: it.variant_id },
        });
        if (!liveVariant || liveVariant.stock < it.quantity) {
          return {
            success: false,
            error: `Stok tidak mencukupi untuk item ${it.product_name_snapshot} (${it.variant_name_snapshot}). Stok tersedia: ${liveVariant?.stock ?? 0}, diminta: ${it.quantity}.`,
          };
        }
      }
    }

    const subtotal = items.reduce((sum, item) => sum + item.price_snapshot * item.quantity, 0);
    const total = subtotal + (orderData.shipping_cost || 0) - (orderData.discount || 0);
    const orderNumber = await generateOrderNumber();
    const adminIdentifier = auth.profile?.name || "Admin";

    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          order_number: orderNumber,
          customer_id: orderData.customer_id,
          status: orderData.status,
          subtotal,
          shipping_cost: orderData.shipping_cost || 0,
          discount: orderData.discount || 0,
          total: Math.max(0, total),
          address_snapshot: address as any,
          customer_note: orderData.customer_note || null,
          admin_note: orderData.admin_note || null,
          payment_method: orderData.payment_method || null,
          payment_reference: orderData.payment_reference || null,
          payment_note: orderData.payment_note || null,
          payment_verified_at: orderData.status === "paid" ? new Date() : null,
          payment_verified_by: orderData.status === "paid" ? adminIdentifier : null,
          created_by: "admin",
          items: {
            create: items.map((it) => ({
              product_id: it.product_id,
              variant_id: it.variant_id,
              product_name_snapshot: it.product_name_snapshot,
              variant_name_snapshot: it.variant_name_snapshot,
              sku_snapshot: it.sku_snapshot || null,
              price_snapshot: it.price_snapshot,
              quantity: it.quantity,
              line_total: it.price_snapshot * it.quantity,
            })),
          },
          status_histories: {
            create: {
              from_status: null,
              to_status: orderData.status,
              note:
                orderData.status === "paid"
                  ? "Pesanan diterbitkan dan ditandai langsung lunas oleh admin"
                  : "Pesanan awal diterbitkan oleh admin",
              created_by: adminIdentifier,
            },
          },
        },
      });

      // Jika langsung lunas, potong stok dan catat stock movement
      if (orderData.status === "paid") {
        for (const it of items) {
          await tx.productVariant.update({
            where: { id: it.variant_id },
            data: { stock: { decrement: it.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              product_id: it.product_id,
              variant_id: it.variant_id,
              order_id: created.id,
              type: "deduction",
              quantity: it.quantity,
              reason: `Pengurangan stok pesanan ${created.order_number}`,
              created_by: adminIdentifier,
            },
          });
        }
      }

      return created;
    });

    // Non-blocking event tracking for order_created
    trackEvent({
      event_name: "order_created",
      order_id: result.id,
      user_id: orderData.customer_id,
      metadata: {
        order_number: result.order_number,
        total: result.total,
        status: result.status,
        item_count: items.length,
      },
    }).catch(() => {});

    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
    return { success: true, orderId: result.id, orderNumber: result.order_number };
  } catch (err: any) {
    return { success: false, error: "Gagal membuat pesanan: " + (err?.message || "Terjadi kesalahan") };
  }
}

/**
 * Verifikasi Pembayaran Manual (Pending -> Paid) beserta Pemotongan Stok Atomik
 */
export async function verifyManualPayment(input: ManualPaymentSchemaInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = manualPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Data pembayaran tidak valid" };
  }

  const { order_id, payment_method, payment_reference, payment_note } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: order_id },
    include: { items: true },
  });

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  if (order.status !== "pending") {
    if (order.status === "paid") {
      return {
        success: false,
        error: "Pesanan ini sudah berstatus Lunas (paid) dan tidak dapat diverifikasi ulang.",
      };
    }
    if (order.status === "completed" || order.status === "cancelled") {
      return {
        success: false,
        error: getStatusTransitionErrorMessage(order.status, "paid"),
      };
    }
    return {
      success: false,
      error: `Hanya pesanan berstatus 'Menunggu Konfirmasi (pending)' yang dapat diverifikasi pembayarannya. Status saat ini: ${order.status}.`,
    };
  }

  // Periksa kecukupan stok semua varian live sebelum memotong
  for (const item of order.items) {
    if (item.variant_id) {
      const liveVariant = await prisma.productVariant.findUnique({
        where: { id: item.variant_id },
      });

      if (!liveVariant) {
        return {
          success: false,
          error: `Varian produk "${item.product_name_snapshot} (${item.variant_name_snapshot})" tidak ditemukan. Status pesanan tetap pending.`,
        };
      }

      if (liveVariant.stock < item.quantity) {
        return {
          success: false,
          error: `Stok produk "${item.product_name_snapshot} (${item.variant_name_snapshot})" tidak mencukupi untuk verifikasi pembayaran. Tersedia: ${liveVariant.stock}, diminta: ${item.quantity}. Status pesanan tetap pending.`,
        };
      }
    }
  }

  const adminId = auth.profile?.id || auth.profile?.user_id || auth.user?.id || "admin";
  const adminName = auth.profile?.name || "Admin";

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Update status pesanan ke paid dan simpan detail pembayaran
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "paid",
          payment_method,
          payment_reference: payment_reference || null,
          payment_note: payment_note || null,
          payment_verified_at: new Date(),
          payment_verified_by: adminId,
        },
      });

      // 2. Potong stok varian & buat stock movement deduction
      for (const item of order.items) {
        if (item.variant_id) {
          const updatedVariant = await tx.productVariant.update({
            where: { id: item.variant_id },
            data: { stock: { decrement: item.quantity } },
          });

          if (updatedVariant.stock < 0) {
            throw new Error(
              `Stok produk "${item.product_name_snapshot}" habis saat proses verifikasi pembayaran.`
            );
          }

          await tx.stockMovement.create({
            data: {
              product_id: item.product_id,
              variant_id: item.variant_id,
              order_id: order.id,
              type: "deduction",
              quantity: item.quantity,
              reason: `Pengurangan stok pesanan ${order.order_number} (Pembayaran diverifikasi)`,
              created_by: adminName,
            },
          });
        }
      }

      // 3. Catat riwayat perubahan status
      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: "pending",
          to_status: "paid",
          note: `Pembayaran diverifikasi via ${payment_method}${payment_reference ? ` (No. Ref: ${payment_reference})` : ""}${payment_note ? ` - Catatan: ${payment_note}` : ""}`,
          created_by: adminName,
        },
      });
    });

    revalidatePath(`/admin/orders/${order_id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memverifikasi pembayaran: " + (err?.message || "Terjadi kesalahan") };
  }
}

/**
 * Batalkan Pesanan (Pending / Paid / Processing -> Cancelled) beserta Pengembalian Stok Atomik
 */
export async function cancelOrder(input: CancelOrderSchemaInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = cancelOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Alasan pembatalan tidak valid" };
  }

  const { order_id, cancellation_reason, note } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: order_id },
    include: { items: true },
  });

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  if (order.status === "cancelled") {
    return { success: false, error: getStatusTransitionErrorMessage("cancelled", "cancelled") };
  }

  if (order.status === "completed") {
    return { success: false, error: getStatusTransitionErrorMessage("completed", "cancelled") };
  }

  if (order.status === "shipped") {
    return { success: false, error: getStatusTransitionErrorMessage("shipped", "cancelled") };
  }

  if (order.status !== "pending" && order.status !== "paid" && order.status !== "processing") {
    return { success: false, error: `Pesanan dengan status '${order.status}' tidak dapat dibatalkan.` };
  }

  // Tentukan apakah stok perlu dikembalikan (hanya jika pesanan sudah berstatus paid atau processing)
  const shouldRestock = order.status === "paid" || order.status === "processing";
  const adminIdentifier = auth.profile?.name || "Admin";

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Update status pesanan ke cancelled
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "cancelled",
          cancelled_at: new Date(),
          cancellation_reason,
        },
      });

      // 2. Kembalikan stok jika sebelumnya sudah dipotong & pastikan stok tidak negatif
      if (shouldRestock) {
        for (const item of order.items) {
          if (item.variant_id) {
            const currentVariant = await tx.productVariant.findUnique({
              where: { id: item.variant_id },
            });

            const currentStock = currentVariant?.stock ?? 0;
            const newStock = Math.max(0, currentStock + item.quantity);

            await tx.productVariant.update({
              where: { id: item.variant_id },
              data: { stock: newStock },
            });

            await tx.stockMovement.create({
              data: {
                product_id: item.product_id,
                variant_id: item.variant_id,
                order_id: order.id,
                type: "restock",
                quantity: item.quantity,
                reason: `Pengembalian stok pembatalan pesanan ${order.order_number}: ${cancellation_reason}`,
                created_by: adminIdentifier,
              },
            });
          }
        }
      }

      // 3. Catat riwayat perubahan status
      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: order.status,
          to_status: "cancelled",
          note: `Pesanan dibatalkan: ${cancellation_reason}${note ? ` (${note})` : ""}${shouldRestock ? " [Stok produk dikembalikan]" : ""}`,
          created_by: adminIdentifier,
        },
      });
    });

    revalidatePath(`/admin/orders/${order_id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal membatalkan pesanan: " + (err?.message || "Terjadi kesalahan") };
  }
}

/**
 * Pembaruan Status Terstruktur (Paid -> Processing, Processing -> Shipped, Shipped -> Completed, dsb)
 */
export async function updateOrderStatus(input: UpdateOrderStatusSchemaInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = updateOrderStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input status tidak valid" };
  }

  const { order_id, to_status, note, courier, tracking_number } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: order_id },
  });

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  // Cek apakah pesanan berstatus akhir (completed atau cancelled)
  if (order.status === "completed" || order.status === "cancelled") {
    return {
      success: false,
      error: getStatusTransitionErrorMessage(order.status, to_status),
    };
  }

  // Jika tujuan status adalah paid atau cancelled, harus melalui fungsi spesifik masing-masing
  if (to_status === "paid") {
    return {
      success: false,
      error: getStatusTransitionErrorMessage(order.status, "paid"),
    };
  }

  if (to_status === "cancelled") {
    return {
      success: false,
      error: getStatusTransitionErrorMessage(order.status, "cancelled"),
    };
  }

  // Validasi aturan transisi
  if (!isValidStatusTransition(order.status, to_status)) {
    return {
      success: false,
      error: getStatusTransitionErrorMessage(order.status, to_status),
    };
  }

  const adminIdentifier = auth.profile?.name || "Admin";

  try {
    await prisma.$transaction(async (tx) => {
      const updateData: any = { status: to_status };

      if (to_status === "shipped") {
        updateData.shipped_at = new Date();
        if (courier) updateData.courier = courier;
        if (tracking_number) updateData.tracking_number = tracking_number;
      }

      await tx.order.update({
        where: { id: order.id },
        data: updateData,
      });

      let historyNote = note;
      if (!historyNote) {
        if (to_status === "shipped") {
          historyNote = `Pesanan dikirim${courier ? ` via ${courier}` : ""}${tracking_number ? ` (No. Resi: ${tracking_number})` : ""}`;
        } else if (to_status === "processing") {
          historyNote = "Pesanan mulai diproses / disiapkan di gudang";
        } else if (to_status === "completed") {
          historyNote = "Pesanan telah selesai diterima dengan sukses";
        } else {
          historyNote = `Status pesanan diubah ke ${to_status}`;
        }
      }

      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: order.status,
          to_status,
          note: historyNote,
          created_by: adminIdentifier,
        },
      });
    });

    revalidatePath(`/admin/orders/${order_id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui status pesanan: " + (err?.message || "Terjadi kesalahan") };
  }
}

/**
 * Edit Pesanan Pending (Hanya diizinkan untuk pesanan berstatus pending)
 */
export async function updatePendingOrder(input: UpdatePendingOrderSchemaInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = updatePendingOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input edit pesanan tidak valid" };
  }

  const { order_id, items, address, shipping_cost, discount, customer_note, admin_note } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: order_id },
  });

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  if (order.status !== "pending") {
    return {
      success: false,
      error: "Hanya pesanan berstatus 'Menunggu Konfirmasi (pending)' yang dapat diedit rinciannya.",
    };
  }

  const subtotal = items.reduce((sum, item) => sum + item.price_snapshot * item.quantity, 0);
  const total = subtotal + (shipping_cost || 0) - (discount || 0);
  const adminIdentifier = auth.profile?.name || "Admin";

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Hapus item lama
      await tx.orderItem.deleteMany({
        where: { order_id: order.id },
      });

      // 2. Buat item baru dan update data pesanan
      await tx.order.update({
        where: { id: order.id },
        data: {
          subtotal,
          shipping_cost: shipping_cost || 0,
          discount: discount || 0,
          total: Math.max(0, total),
          address_snapshot: address as any,
          customer_note: customer_note || null,
          admin_note: admin_note || null,
          items: {
            create: items.map((it) => ({
              product_id: it.product_id,
              variant_id: it.variant_id,
              product_name_snapshot: it.product_name_snapshot,
              variant_name_snapshot: it.variant_name_snapshot,
              sku_snapshot: it.sku_snapshot || null,
              price_snapshot: it.price_snapshot,
              quantity: it.quantity,
              line_total: it.price_snapshot * it.quantity,
            })),
          },
        },
      });

      // 3. Catat riwayat perubahan
      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: "pending",
          to_status: "pending",
          note: "Rincian item / biaya pesanan pending diperbarui oleh admin",
          created_by: adminIdentifier,
        },
      });
    });

    revalidatePath(`/admin/orders/${order_id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan perubahan pesanan: " + (err?.message || "Terjadi kesalahan") };
  }
}

/**
 * Menambahkan atau memperbarui catatan internal admin
 */
export async function addOrderAdminNote(input: { order_id: string; admin_note: string }) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const parsed = addAdminNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Catatan admin tidak valid" };
  }

  try {
    await prisma.order.update({
      where: { id: parsed.data.order_id },
      data: { admin_note: parsed.data.admin_note },
    });

    revalidatePath(`/admin/orders/${parsed.data.order_id}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan catatan admin." };
  }
}

// Backward compatibility helper
export async function updateOrderStatusBasic(id: string, status: string) {
  return await updateOrderStatus({ order_id: id, to_status: status as OrderStatus });
}
