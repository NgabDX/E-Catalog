import { prisma } from "../src/lib/prisma/client";
import {
  getAppSettingsMap,
  setAppSetting,
  getPendingOrdersNeedingFollowUp,
  getPendingOrdersFollowUpList,
  triggerAutoCancelPendingOrders,
} from "../src/lib/actions/settings";

process.env.TEST_ADMIN_BYPASS = "true";

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`[FAIL] ASSERTION FAILED: ${msg}`);
    throw new Error(msg);
  }
  console.log(`  ✓ [PASS] ${msg}`);
}

async function main() {
  console.log("\n=======================================================");
  console.log("TEST SUITE: PENDING ORDER FOLLOW-UP & AUTO-CANCEL");
  console.log("=======================================================\n");

  // 0. Setup Fixtures
  console.log("--- 0. Setup Test Data & Fixtures ---");
  const testCustomer = await prisma.profile.findFirst({
    where: { role: "customer" },
  });
  if (!testCustomer) {
    throw new Error("No customer profile found in database");
  }

  const sampleProduct = await prisma.product.findFirst({
    where: { is_active: true },
    include: { variants: true },
  });
  if (!sampleProduct || sampleProduct.variants.length === 0) {
    throw new Error("No product variant found in database");
  }

  const testVariant = sampleProduct.variants[0];
  const initialVariantStock = testVariant.stock;

  const now = Date.now();
  const date10hAgo = new Date(now - 10 * 60 * 60 * 1000);
  const date30hAgo = new Date(now - 30 * 60 * 60 * 1000);
  const date80hAgo = new Date(now - 80 * 60 * 60 * 1000);

  // Create Order A: pending 10h ago
  const orderA = await prisma.order.create({
    data: {
      order_number: `TEST-ORD-10H-${now}`,
      customer_id: testCustomer.id,
      status: "pending",
      subtotal: 50000,
      total: 50000,
      created_at: date10hAgo,
      address_snapshot: { city: "Denpasar", province: "Bali" },
      items: {
        create: {
          product_id: sampleProduct.id,
          variant_id: testVariant.id,
          product_name_snapshot: sampleProduct.name,
          variant_name_snapshot: testVariant.name,
          price_snapshot: 50000,
          quantity: 1,
          line_total: 50000,
        },
      },
    },
  });

  // Create Order B: pending 30h ago (> 24h)
  const orderB = await prisma.order.create({
    data: {
      order_number: `TEST-ORD-30H-${now}`,
      customer_id: testCustomer.id,
      status: "pending",
      subtotal: 75000,
      total: 75000,
      created_at: date30hAgo,
      address_snapshot: { city: "Badung", province: "Bali" },
      items: {
        create: {
          product_id: sampleProduct.id,
          variant_id: testVariant.id,
          product_name_snapshot: sampleProduct.name,
          variant_name_snapshot: testVariant.name,
          price_snapshot: 75000,
          quantity: 1,
          line_total: 75000,
        },
      },
    },
  });

  // Create Order C: pending 80h ago (> 72h) with simulated stock deduction to verify stock return
  const orderC = await prisma.order.create({
    data: {
      order_number: `TEST-ORD-80H-${now}`,
      customer_id: testCustomer.id,
      status: "pending",
      subtotal: 100000,
      total: 100000,
      created_at: date80hAgo,
      address_snapshot: { city: "Gianyar", province: "Bali" },
      items: {
        create: {
          product_id: sampleProduct.id,
          variant_id: testVariant.id,
          product_name_snapshot: sampleProduct.name,
          variant_name_snapshot: testVariant.name,
          price_snapshot: 100000,
          quantity: 2,
          line_total: 100000,
        },
      },
    },
  });

  // Simulate stock deduction for Order C
  await prisma.stockMovement.create({
    data: {
      product_id: sampleProduct.id,
      variant_id: testVariant.id,
      order_id: orderC.id,
      type: "deduction",
      quantity: 2,
      reason: `Pengurangan stok pesanan ${orderC.order_number}`,
      created_by: "Test Setup",
    },
  });
  // Reduce variant stock
  await prisma.productVariant.update({
    where: { id: testVariant.id },
    data: { stock: Math.max(0, initialVariantStock - 2) },
  });

  // Create Order D: paid 80h ago (must NEVER be touched)
  const orderD = await prisma.order.create({
    data: {
      order_number: `TEST-ORD-PAID-80H-${now}`,
      customer_id: testCustomer.id,
      status: "paid",
      subtotal: 120000,
      total: 120000,
      created_at: date80hAgo,
      address_snapshot: { city: "Denpasar", province: "Bali" },
      items: {
        create: {
          product_id: sampleProduct.id,
          variant_id: testVariant.id,
          product_name_snapshot: sampleProduct.name,
          variant_name_snapshot: testVariant.name,
          price_snapshot: 120000,
          quantity: 1,
          line_total: 120000,
        },
      },
    },
  });

  // Create Order E: processing 80h ago (must NEVER be touched)
  const orderE = await prisma.order.create({
    data: {
      order_number: `TEST-ORD-PROC-80H-${now}`,
      customer_id: testCustomer.id,
      status: "processing",
      subtotal: 150000,
      total: 150000,
      created_at: date80hAgo,
      address_snapshot: { city: "Denpasar", province: "Bali" },
      items: {
        create: {
          product_id: sampleProduct.id,
          variant_id: testVariant.id,
          product_name_snapshot: sampleProduct.name,
          variant_name_snapshot: testVariant.name,
          price_snapshot: 150000,
          quantity: 1,
          line_total: 150000,
        },
      },
    },
  });

  console.log("  ✓ Fixtures Order A, B, C, D, E berhasil disiapkan.");

  // 1. Test AppSetting key pending_order_followup_hours
  console.log("\n--- 1. Test AppSetting Key 'pending_order_followup_hours' ---");
  await setAppSetting("pending_order_followup_hours", "24");
  const settings = await getAppSettingsMap();
  assert(
    settings["pending_order_followup_hours"] === "24",
    "Setting pending_order_followup_hours tersimpan dengan nilai '24'"
  );

  // 2. Test Helper getPendingOrdersNeedingFollowUp
  console.log("\n--- 2. Test Helper getPendingOrdersNeedingFollowUp ---");
  const breakdown = await getPendingOrdersNeedingFollowUp();
  console.log({
    followupHours: breakdown.followupHours,
    totalCount: breakdown.totalCount,
    over24hCount: breakdown.over24h.length,
    over72hCount: breakdown.over72h.length,
  });

  assert(breakdown.followupHours === 24, "Threshold follow-up default adalah 24 jam");

  const foundA = breakdown.allPending.some((o) => o.id === orderA.id);
  assert(!foundA, "Order A (10 jam lalu) TIDAK masuk dalam daftar follow-up > 24 jam");

  const foundB_24 = breakdown.over24h.some((o) => o.id === orderB.id);
  assert(foundB_24, "Order B (30 jam lalu) MASUK dalam over24h");

  const foundB_72 = breakdown.over72h.some((o) => o.id === orderB.id);
  assert(!foundB_72, "Order B (30 jam lalu) TIDAK masuk dalam over72h");

  const foundC_24 = breakdown.over24h.some((o) => o.id === orderC.id);
  assert(foundC_24, "Order C (80 jam lalu) MASUK dalam over24h");

  const foundC_72 = breakdown.over72h.some((o) => o.id === orderC.id);
  assert(foundC_72, "Order C (80 jam lalu) MASUK dalam over72h");

  const foundD = breakdown.allPending.some((o) => o.id === orderD.id);
  assert(!foundD, "Order D (paid) TIDAK PERNAH masuk dalam pending follow-up");

  const foundE = breakdown.allPending.some((o) => o.id === orderE.id);
  assert(!foundE, "Order E (processing) TIDAK PERNAH masuk dalam pending follow-up");

  // Check required data fields: nomor pesanan, customer, tanggal, total, link detail
  const targetB = breakdown.over24h.find((o) => o.id === orderB.id);
  assert(!!targetB?.order_number, "Field nomor pesanan ada");
  assert(targetB?.customer_name === testCustomer.full_name, "Field nama customer ada dan cocok");
  assert(targetB?.total === 75000, "Field total ada dan sesuai nominal");
  assert(!!targetB?.created_at, "Field tanggal pesanan (created_at) ada");
  assert(targetB?.hours_pending! >= 29, "Field hours_pending terhitung akurat (>= 29 jam)");

  // 3. Test Auto-Cancel Disabled by Default
  console.log("\n--- 3. Test Auto-Cancel Disabled by Default ---");
  await setAppSetting("auto_cancel_pending_enabled", "false");
  const cancelDisabledRes = await triggerAutoCancelPendingOrders();
  assert(
    !cancelDisabledRes.success,
    "triggerAutoCancelPendingOrders gagal/ditolak saat auto_cancel_pending_enabled = false"
  );
  assert(
    Boolean(cancelDisabledRes.error?.includes("tidak diaktifkan")),
    "Pesan error menyatakan fitur auto-cancel tidak diaktifkan"
  );

  // 4. Test Auto-Cancel When Enabled
  console.log("\n--- 4. Test Auto-Cancel Execution When Enabled ---");
  await setAppSetting("auto_cancel_pending_enabled", "true");
  await setAppSetting("auto_cancel_pending_hours", "72");

  const cancelRes = await triggerAutoCancelPendingOrders();
  assert(cancelRes.success, "triggerAutoCancelPendingOrders berhasil saat diaktifkan");
  assert(
    cancelRes.cancelled_orders?.includes(orderC.order_number) === true,
    "Order C (> 72 jam) berhasil dibatalkan otomatis"
  );
  assert(
    cancelRes.cancelled_orders?.includes(orderB.order_number) === false,
    "Order B (30 jam lalu) TIDAK dibatalkan karena belum > 72 jam"
  );
  assert(
    cancelRes.cancelled_orders?.includes(orderA.order_number) === false,
    "Order A (10 jam lalu) TIDAK dibatalkan"
  );

  // 5. Verify Order C Status, Cancellation Reason, History, and Stock Restoration
  console.log("\n--- 5. Verify Order C Status, History, and Stock Restock ---");
  const refreshedC = await prisma.order.findUnique({
    where: { id: orderC.id },
    include: {
      status_histories: true,
      stock_movements: true,
    },
  });

  assert(refreshedC?.status === "cancelled", "Status Order C berubah menjadi 'cancelled'");
  assert(
    refreshedC?.cancellation_reason === "Auto-cancel: pesanan pending melewati batas waktu.",
    "cancellation_reason Order C tepat: 'Auto-cancel: pesanan pending melewati batas waktu.'"
  );

  const autoCancelHistory = refreshedC?.status_histories.find(
    (h) => h.to_status === "cancelled"
  );
  assert(!!autoCancelHistory, "OrderStatusHistory untuk pembatalan berhasil dibuat");
  assert(
    autoCancelHistory?.note === "Auto-cancel: pesanan pending melewati batas waktu.",
    "OrderStatusHistory note tepat: 'Auto-cancel: pesanan pending melewati batas waktu.'"
  );
  assert(
    autoCancelHistory?.from_status === "pending",
    "OrderStatusHistory mencatat from_status = pending"
  );

  // Verify stock restoration for Order C
  const restockMovement = refreshedC?.stock_movements.find(
    (sm) => sm.type === "restock"
  );
  assert(!!restockMovement, "StockMovement bertipe 'restock' berhasil dibuat");
  assert(restockMovement?.quantity === 2, "Kuantitas restock sesuai dengan item yang dikurangi (2)");

  const finalVariant = await prisma.productVariant.findUnique({
    where: { id: testVariant.id },
  });
  assert(
    finalVariant?.stock === initialVariantStock,
    "Stok varian dupa telah dikembalikan sepenuhnya ke stok semula"
  );

  // 6. Verify Paid and Processing Orders are Untouched
  console.log("\n--- 6. Verify Paid and Processing Orders are Untouched ---");
  const refreshedD = await prisma.order.findUnique({ where: { id: orderD.id } });
  assert(refreshedD?.status === "paid", "Order D tetap berstatus 'paid' dan tidak terpengaruh");

  const refreshedE = await prisma.order.findUnique({ where: { id: orderE.id } });
  assert(refreshedE?.status === "processing", "Order E tetap berstatus 'processing' dan tidak terpengaruh");

  // 7. Cleanup Fixtures
  console.log("\n--- 7. Cleanup Test Data ---");
  await prisma.stockMovement.deleteMany({
    where: { order_id: { in: [orderA.id, orderB.id, orderC.id, orderD.id, orderE.id] } },
  });
  await prisma.orderStatusHistory.deleteMany({
    where: { order_id: { in: [orderA.id, orderB.id, orderC.id, orderD.id, orderE.id] } },
  });
  await prisma.orderItem.deleteMany({
    where: { order_id: { in: [orderA.id, orderB.id, orderC.id, orderD.id, orderE.id] } },
  });
  await prisma.order.deleteMany({
    where: { id: { in: [orderA.id, orderB.id, orderC.id, orderD.id, orderE.id] } },
  });

  // Restore initial settings
  await setAppSetting("auto_cancel_pending_enabled", "false");
  console.log("  ✓ Data fixtures berhasil dibersihkan.");

  console.log("\n=======================================================");
  console.log("ALL PENDING FOLLOW-UP & AUTO-CANCEL TESTS PASSED!");
  console.log("=======================================================\n");
}

main()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
