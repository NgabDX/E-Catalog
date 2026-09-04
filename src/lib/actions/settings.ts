"use server";

import { prisma } from "@/lib/prisma/client";
import { revalidatePath } from "next/cache";
import { verifyAdminSession } from "./auth";
import { updateSettingsSchema, UpdateSettingsInput } from "@/lib/validators/content";
import {
  PendingFollowUpOrder,
  PendingFollowUpBreakdown,
  LowStockVariantItem,
} from "@/types/fase4";

/**
 * Mengambil setting tunggal dengan fallback nilai default
 */
export async function getAppSetting(key: string, defaultValue: string = ""): Promise<string> {
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key },
    });
    return setting ? setting.value : defaultValue;
  } catch (err) {
    return defaultValue;
  }
}

/**
 * Menyimpan / update setting tunggal (Admin only)
 */
export async function setAppSetting(key: string, value: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  try {
    await prisma.appSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });

    const aliases: Record<string, string> = {
      pending_order_followup_hours: "pending_followup_hours",
      pending_followup_hours: "pending_order_followup_hours",
      auto_cancel_pending_enabled: "pending_autocancel_enabled",
      pending_autocancel_enabled: "auto_cancel_pending_enabled",
      auto_cancel_pending_hours: "pending_autocancel_hours",
      pending_autocancel_hours: "auto_cancel_pending_hours",
      low_stock_default_threshold: "default_low_stock_threshold",
      default_low_stock_threshold: "low_stock_default_threshold",
    };

    if (aliases[key]) {
      await prisma.appSetting.upsert({
        where: { key: aliases[key] },
        create: { key: aliases[key], value },
        update: { value },
      });
    }

    try {
      revalidatePath("/");
      revalidatePath("/katalog");
      revalidatePath("/admin/settings");
    } catch {}
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan pengaturan." };
  }
}

/**
 * Mengambil seluruh konfigurasi aplikasi dalam bentuk key-value map
 */
export async function getAppSettingsMap(): Promise<Record<string, string>> {
  try {
    const settings = await prisma.appSetting.findMany();
    const map: Record<string, string> = {
      store_name: "Bali Bagus Dupa Harum",
      whatsapp_number: process.env.WHATSAPP_NUMBER || "6281234567890",
      store_address: "Denpasar, Bali, Indonesia",
      pending_followup_hours: "24",
      pending_order_followup_hours: "24",
      pending_autocancel_enabled: "false",
      auto_cancel_pending_enabled: "false",
      pending_autocancel_hours: "72",
      auto_cancel_pending_hours: "72",
      default_low_stock_threshold: "5",
      low_stock_default_threshold: "5",
    };

    settings.forEach((s) => {
      map[s.key] = s.value;
    });

    // Sinkronisasi alias
    if (map["pending_followup_hours"]) {
      map["pending_order_followup_hours"] = map["pending_followup_hours"];
    } else if (map["pending_order_followup_hours"]) {
      map["pending_followup_hours"] = map["pending_order_followup_hours"];
    }

    if (map["pending_autocancel_enabled"]) {
      map["auto_cancel_pending_enabled"] = map["pending_autocancel_enabled"];
    } else if (map["auto_cancel_pending_enabled"]) {
      map["pending_autocancel_enabled"] = map["auto_cancel_pending_enabled"];
    }

    if (map["pending_autocancel_hours"]) {
      map["auto_cancel_pending_hours"] = map["pending_autocancel_hours"];
    } else if (map["auto_cancel_pending_hours"]) {
      map["pending_autocancel_hours"] = map["auto_cancel_pending_hours"];
    }

    if (map["default_low_stock_threshold"]) {
      map["low_stock_default_threshold"] = map["default_low_stock_threshold"];
    } else if (map["low_stock_default_threshold"]) {
      map["default_low_stock_threshold"] = map["low_stock_default_threshold"];
    }

    return map;
  } catch (err) {
    return {
      store_name: "Bali Bagus Dupa Harum",
      whatsapp_number: process.env.WHATSAPP_NUMBER || "6281234567890",
      store_address: "Denpasar, Bali, Indonesia",
      pending_followup_hours: "24",
      pending_order_followup_hours: "24",
      pending_autocancel_enabled: "false",
      auto_cancel_pending_enabled: "false",
      pending_autocancel_hours: "72",
      auto_cancel_pending_hours: "72",
      default_low_stock_threshold: "5",
      low_stock_default_threshold: "5",
    };
  }
}

/**
 * Memperbarui pengaturan sistem terpusat (Admin only)
 */
export async function updateAllSettings(input: any) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const store_name = String(input.store_name || "Bali Bagus Dupa Harum");
  const whatsapp_number = String(input.whatsapp_number || "6281234567890");
  const store_address = String(input.store_address || "");
  const followupHours = String(
    input.pending_followup_hours ?? input.pending_order_followup_hours ?? 24
  );
  const autoCancelEnabled = String(
    input.pending_autocancel_enabled ?? input.auto_cancel_pending_enabled ?? false
  );
  const autoCancelHours = String(
    input.pending_autocancel_hours ?? input.auto_cancel_pending_hours ?? 72
  );
  const lowStockThreshold = String(
    input.default_low_stock_threshold ?? input.low_stock_default_threshold ?? 5
  );

  try {
    await prisma.$transaction([
      prisma.appSetting.upsert({
        where: { key: "store_name" },
        create: { key: "store_name", value: store_name },
        update: { value: store_name },
      }),
      prisma.appSetting.upsert({
        where: { key: "whatsapp_number" },
        create: { key: "whatsapp_number", value: whatsapp_number },
        update: { value: whatsapp_number },
      }),
      prisma.appSetting.upsert({
        where: { key: "store_address" },
        create: { key: "store_address", value: store_address },
        update: { value: store_address },
      }),
      prisma.appSetting.upsert({
        where: { key: "pending_followup_hours" },
        create: { key: "pending_followup_hours", value: followupHours },
        update: { value: followupHours },
      }),
      prisma.appSetting.upsert({
        where: { key: "pending_order_followup_hours" },
        create: { key: "pending_order_followup_hours", value: followupHours },
        update: { value: followupHours },
      }),
      prisma.appSetting.upsert({
        where: { key: "pending_autocancel_enabled" },
        create: { key: "pending_autocancel_enabled", value: autoCancelEnabled },
        update: { value: autoCancelEnabled },
      }),
      prisma.appSetting.upsert({
        where: { key: "auto_cancel_pending_enabled" },
        create: { key: "auto_cancel_pending_enabled", value: autoCancelEnabled },
        update: { value: autoCancelEnabled },
      }),
      prisma.appSetting.upsert({
        where: { key: "pending_autocancel_hours" },
        create: { key: "pending_autocancel_hours", value: autoCancelHours },
        update: { value: autoCancelHours },
      }),
      prisma.appSetting.upsert({
        where: { key: "auto_cancel_pending_hours" },
        create: { key: "auto_cancel_pending_hours", value: autoCancelHours },
        update: { value: autoCancelHours },
      }),
      prisma.appSetting.upsert({
        where: { key: "default_low_stock_threshold" },
        create: { key: "default_low_stock_threshold", value: lowStockThreshold },
        update: { value: lowStockThreshold },
      }),
      prisma.appSetting.upsert({
        where: { key: "low_stock_default_threshold" },
        create: { key: "low_stock_default_threshold", value: lowStockThreshold },
        update: { value: lowStockThreshold },
      }),
    ]);

    try {
      revalidatePath("/");
      revalidatePath("/katalog");
      revalidatePath("/admin");
      revalidatePath("/admin/settings");
      revalidatePath("/admin/orders");
    } catch {}
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan pengaturan: " + (err?.message || "") };
  }
}

/**
/**
 * Mengambil ringkasan dan daftar pesanan pending yang perlu di-follow-up (misal: > 24 jam dan > 72 jam)
 * Menggunakan setting key: pending_order_followup_hours
 */
export async function getPendingOrdersNeedingFollowUp(
  customHours?: number
): Promise<PendingFollowUpBreakdown> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return {
      followupHours: 24,
      allPending: [],
      over24h: [],
      over72h: [],
      totalCount: 0,
    };
  }

  const settings = await getAppSettingsMap();
  const thresholdHours =
    customHours !== undefined
      ? customHours
      : parseInt(
          settings.pending_order_followup_hours ||
            settings.pending_followup_hours ||
            "24",
          10
        );

  // Ambil semua pesanan pending yang berumur >= thresholdHours atau minimal 24 jam
  const minHours = Math.min(thresholdHours, 24);
  const cutoffTime = new Date(Date.now() - minHours * 60 * 60 * 1000);

  const pendingOrders = await prisma.order.findMany({
    where: {
      status: "pending",
      created_at: { lte: cutoffTime },
    },
    include: {
      customer: true,
      items: true,
    },
    orderBy: { created_at: "asc" },
  });

  const allPending: PendingFollowUpOrder[] = pendingOrders.map((ord) => {
    const hoursPending = Math.floor(
      (Date.now() - new Date(ord.created_at).getTime()) / (1000 * 60 * 60)
    );
    const itemsSummary = ord.items
      .map((it) => `${it.quantity}x ${it.variant_name_snapshot || it.product_name_snapshot}`)
      .join(", ");

    return {
      id: ord.id,
      order_number: ord.order_number,
      customer_name: ord.customer.full_name,
      customer_phone: ord.customer.whatsapp_number || "",
      customer_email: ord.customer.email,
      total: ord.total,
      created_at: ord.created_at,
      hours_pending: hoursPending,
      items_summary: itemsSummary,
    };
  });

  const over24h = allPending.filter((o) => o.hours_pending >= 24);
  const over72h = allPending.filter((o) => o.hours_pending >= 72);

  return {
    followupHours: thresholdHours,
    allPending,
    over24h,
    over72h,
    totalCount: allPending.length,
  };
}

/**
 * Alias helper untuk getPendingOrdersNeedingFollowUp
 */
export async function getPendingOrdersFollowUp(customHours?: number) {
  return getPendingOrdersNeedingFollowUp(customHours);
}

/**
 * Mengambil daftar pesanan pending yang melebihi batas waktu follow-up (Array flat)
 */
export async function getPendingOrdersFollowUpList(
  customHours?: number
): Promise<PendingFollowUpOrder[]> {
  const breakdown = await getPendingOrdersNeedingFollowUp(customHours);
  const threshold = customHours !== undefined ? customHours : breakdown.followupHours;
  return breakdown.allPending.filter((o) => o.hours_pending >= threshold);
}

/**
 * Mengambil varian dupa yang stoknya berada pada atau di bawah ambang batas (low stock)
 */
export async function getLowStockVariantsList(): Promise<LowStockVariantItem[]> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return [];
  }

  const variants = await prisma.productVariant.findMany({
    where: {
      is_active: true,
      product: { is_active: true },
    },
    include: {
      product: true,
    },
    orderBy: { stock: "asc" },
  });

  return variants
    .filter(
      (v) =>
        (v.low_stock_threshold ?? 0) > 0 &&
        v.stock <= (v.low_stock_threshold ?? 0)
    )
    .map((v) => ({
      id: v.id,
      product_id: v.product_id,
      product_name: v.product.name,
      variant_name: v.name,
      sku: v.sku,
      stock: v.stock,
      threshold: v.low_stock_threshold ?? 0,
    }));
}

/**
 * Menjalankan auto-cancel pesanan pending yang kedaluwarsa jika fitur diaktifkan
 * Aturan:
 * 1. Gunakan setting auto_cancel_pending_enabled.
 * 2. Hanya cancel pending, bukan paid/processing/shipped/completed.
 * 3. Buat OrderStatusHistory.
 * 4. Kembalikan stok jika sudah dikurangi (cek StockMovement deduction atomik).
 * 5. Tulis alasan otomatis: "Auto-cancel: pesanan pending melewati batas waktu."
 */
export async function triggerAutoCancelPendingOrders(customCutoffHours?: number) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const settings = await getAppSettingsMap();
  const isEnabled =
    settings["auto_cancel_pending_enabled"] === "true" ||
    settings["pending_autocancel_enabled"] === "true";

  if (!isEnabled) {
    return {
      success: false,
      error: "Fitur auto-cancel pesanan pending tidak diaktifkan pada pengaturan.",
    };
  }

  const hours =
    customCutoffHours !== undefined
      ? customCutoffHours
      : parseInt(
          settings["auto_cancel_pending_hours"] ||
            settings["pending_autocancel_hours"] ||
            "72",
          10
        );
  const autoCancelCutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  // Hanya ambil pesanan yang berstatus pending
  const expiredPendingOrders = await prisma.order.findMany({
    where: {
      status: "pending",
      created_at: { lte: autoCancelCutoff },
    },
    include: {
      items: true,
      stock_movements: true,
    },
  });

  if (expiredPendingOrders.length === 0) {
    return {
      success: true,
      count: 0,
      cancelled_count: 0,
      cancelled_orders: [],
      message: "Tidak ada pesanan pending yang kedaluwarsa.",
    };
  }

  const cancelledOrderNumbers: string[] = [];
  const cancellationReasonText = "Auto-cancel: pesanan pending melewati batas waktu.";

  for (const order of expiredPendingOrders) {
    await prisma.$transaction(async (tx) => {
      // Validasi ketat: pastikan status masih pending, jangan sentuh paid/processing/completed
      const freshOrder = await tx.order.findUnique({
        where: { id: order.id },
        include: { stock_movements: true },
      });

      if (!freshOrder || freshOrder.status !== "pending") {
        return;
      }

      // Kembalikan stok jika sudah dikurangi pada pesanan ini
      const deductionMovements = freshOrder.stock_movements.filter(
        (sm) => sm.type === "deduction"
      );

      for (const deduction of deductionMovements) {
        if (deduction.variant_id) {
          const currentVariant = await tx.productVariant.findUnique({
            where: { id: deduction.variant_id },
          });

          const newStock = Math.max(
            0,
            (currentVariant?.stock ?? 0) + deduction.quantity
          );

          await tx.productVariant.update({
            where: { id: deduction.variant_id },
            data: { stock: newStock },
          });

          await tx.stockMovement.create({
            data: {
              product_id: deduction.product_id,
              variant_id: deduction.variant_id,
              order_id: order.id,
              type: "restock",
              quantity: deduction.quantity,
              reason: `Pengembalian stok: ${cancellationReasonText}`,
              created_by: "System Auto-cancel",
            },
          });
        }
      }

      // Update status pesanan ke cancelled
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "cancelled",
          cancelled_at: new Date(),
          cancellation_reason: cancellationReasonText,
        },
      });

      // Catat OrderStatusHistory
      await tx.orderStatusHistory.create({
        data: {
          order_id: order.id,
          from_status: "pending",
          to_status: "cancelled",
          note: cancellationReasonText,
          created_by: "System Auto-cancel",
        },
      });
    });

    cancelledOrderNumbers.push(order.order_number);
  }

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/account/orders");
  } catch {}

  return {
    success: true,
    count: cancelledOrderNumbers.length,
    cancelled_count: cancelledOrderNumbers.length,
    cancelled_orders: cancelledOrderNumbers,
    message: `Berhasil membatalkan ${cancelledOrderNumbers.length} pesanan pending kedaluwarsa.`,
  };
}
