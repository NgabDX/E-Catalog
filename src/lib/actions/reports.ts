"use server";

import { prisma } from "@/lib/prisma/client";
import { verifyAdminSession } from "./auth";
import { ReportsFilterParams, ReportsSummaryResult } from "@/types/fase4";
import { reportsFilterSchema } from "@/lib/validators/content";

/**
 * Mengambil ringkasan laporan bisnis komprehensif untuk periode tertentu (Admin only)
 */
export async function getBusinessReports(params?: ReportsFilterParams): Promise<ReportsSummaryResult> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  const parsed = reportsFilterSchema.safeParse(params || {});
  const sDate = parsed.success ? (parsed.data.startDate || parsed.data.start_date) : undefined;
  const eDate = parsed.success ? (parsed.data.endDate || parsed.data.end_date) : undefined;
  const status = parsed.success ? parsed.data.status : undefined;

  // Tentukan batas waktu (default: 30 hari terakhir jika tidak ada parameter)
  const end = eDate ? new Date(eDate + "T23:59:59.999Z") : new Date();
  const start = sDate
    ? new Date(sDate + "T00:00:00.000Z")
    : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const whereCondition: any = {
    created_at: {
      gte: start,
      lte: end,
    },
  };

  if (status && status !== "all") {
    whereCondition.status = status;
  }

  // 1. Ambil seluruh pesanan pada periode
  const orders = await prisma.order.findMany({
    where: whereCondition,
    include: {
      customer: true,
      items: true,
    },
    orderBy: { created_at: "desc" },
  });

  const totalOrders = orders.length;

  // 2. Hitung distribusi status
  const statusDistribution: Record<string, number> = {
    pending: 0,
    paid: 0,
    processing: 0,
    shipped: 0,
    completed: 0,
    cancelled: 0,
  };

  orders.forEach((ord) => {
    if (statusDistribution[ord.status] !== undefined) {
      statusDistribution[ord.status]++;
    } else {
      statusDistribution[ord.status] = 1;
    }
  });

  // 3. Pisahkan pesanan valid vs cancelled (Cancelled TIDAK dihitung sebagai omset)
  const validOrders = orders.filter((ord) => ord.status !== "cancelled");
  const cancelledOrdersCount = statusDistribution.cancelled || 0;
  const validOrdersCount = validOrders.length;

  const totalRevenue = validOrders.reduce((sum, ord) => sum + ord.total, 0);
  const averageOrderValue = validOrdersCount > 0 ? Math.round(totalRevenue / validOrdersCount) : 0;

  // 4. Hitung Top Produk (dari order valid)
  const productSalesMap = new Map<string, { name: string; quantity: number; sales: number }>();
  // 5. Hitung Top Varian (dari order valid)
  const variantSalesMap = new Map<string, { productName: string; variantName: string; sku: string | null; quantity: number; sales: number }>();

  validOrders.forEach((ord) => {
    ord.items.forEach((item) => {
      // Agregasi Produk
      const prodKey = item.product_name_snapshot;
      const currentProd = productSalesMap.get(prodKey) || {
        name: item.product_name_snapshot,
        quantity: 0,
        sales: 0,
      };
      currentProd.quantity += item.quantity;
      currentProd.sales += item.line_total;
      productSalesMap.set(prodKey, currentProd);

      // Agregasi Varian
      const varKey = `${item.product_name_snapshot} - ${item.variant_name_snapshot}`;
      const currentVar = variantSalesMap.get(varKey) || {
        productName: item.product_name_snapshot,
        variantName: item.variant_name_snapshot,
        sku: item.sku_snapshot,
        quantity: 0,
        sales: 0,
      };
      currentVar.quantity += item.quantity;
      currentVar.sales += item.line_total;
      variantSalesMap.set(varKey, currentVar);
    });
  });

  const topProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
    .map((p) => ({
      product_name: p.name,
      total_quantity: p.quantity,
      total_sales: p.sales,
    }));

  const topVariants = Array.from(variantSalesMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
    .map((v) => ({
      product_name: v.productName,
      variant_name: v.variantName,
      sku: v.sku,
      total_quantity: v.quantity,
      total_sales: v.sales,
    }));

  // 6. Hitung Top Customer (dari order valid)
  const customerMap = new Map<string, { id: string; name: string; email: string; whatsapp: string | null; count: number; spent: number }>();

  validOrders.forEach((ord) => {
    const custId = ord.customer_id;
    const currentCust = customerMap.get(custId) || {
      id: custId,
      name: ord.customer.full_name,
      email: ord.customer.email,
      whatsapp: ord.customer.whatsapp_number,
      count: 0,
      spent: 0,
    };
    currentCust.count += 1;
    currentCust.spent += ord.total;
    customerMap.set(custId, currentCust);
  });

  const topCustomers = Array.from(customerMap.values())
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)
    .map((c) => ({
      customer_id: c.id,
      name: c.name,
      email: c.email,
      whatsapp: c.whatsapp,
      orders_count: c.count,
      total_spent: c.spent,
    }));

  return {
    period: {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    },
    totalOrders,
    validOrdersCount,
    cancelledOrdersCount,
    totalRevenue,
    averageOrderValue,
    statusDistribution,
    topProducts,
    topVariants,
    topCustomers,
  };
}

/**
 * Menghasilkan string CSV dari data laporan pesanan periode tertentu
 */
export async function generateOrdersCsvReport(params?: ReportsFilterParams): Promise<string> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  const reports = await getBusinessReports(params);
  const start = new Date(reports.period.startDate + "T00:00:00.000Z");
  const end = new Date(reports.period.endDate + "T23:59:59.999Z");

  const orders = await prisma.order.findMany({
    where: {
      created_at: { gte: start, lte: end },
    },
    include: {
      customer: true,
      items: true,
    },
    orderBy: { created_at: "desc" },
  });

  // Header CSV
  const csvRows: string[] = [
    [
      "Nomor Pesanan",
      "Tanggal Dibuat",
      "Nama Pelanggan",
      "WhatsApp",
      "Status",
      "Jumlah Item",
      "Subtotal",
      "Ongkos Kirim",
      "Diskon",
      "Total (Rp)",
      "Metode Bayar",
      "Kurir",
      "No Resi",
    ].join(","),
  ];

  orders.forEach((ord) => {
    const totalQty = ord.items.reduce((s, it) => s + it.quantity, 0);
    const dateStr = new Date(ord.created_at).toISOString().split("T")[0];
    const customerName = `"${ord.customer.full_name.replace(/"/g, '""')}"`;
    const customerPhone = ord.customer.whatsapp_number ? `"'${ord.customer.whatsapp_number}"` : '""';
    const paymentMethod = `"${(ord.payment_method || "-").replace(/"/g, '""')}"`;
    const courier = `"${(ord.courier || "-").replace(/"/g, '""')}"`;
    const trackingNumber = `"${(ord.tracking_number || "-").replace(/"/g, '""')}"`;

    csvRows.push(
      [
        ord.order_number,
        dateStr,
        customerName,
        customerPhone,
        ord.status,
        totalQty,
        ord.subtotal,
        ord.shipping_cost,
        ord.discount,
        ord.total,
        paymentMethod,
        courier,
        trackingNumber,
      ].join(",")
    );
  });

  return csvRows.join("\n");
}
