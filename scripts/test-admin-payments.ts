process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import { getAdminPaymentsList } from "../src/lib/actions/payment";
import { PaymentStatus } from "@prisma/client";

let passed = 0;
let failed = 0;

function assert(condition: any, message: string) {
  if (Boolean(condition)) {
    passed++;
    console.log(`  ✓ [PASS] ${message}`);
  } else {
    failed++;
    console.error(`  ✗ [FAIL] ${message}`);
  }
}

async function runAdminPaymentsTests() {
  console.log("\n=======================================================");
  console.log("TEST SUITE: ADMIN PAYMENT DASHBOARD (TRACK A FASE 4)");
  console.log("=======================================================\n");

  const suffix = Date.now();
  let customerId = "";
  let productId = "";
  let variantId = "";
  const orderIds: string[] = [];
  const paymentIds: string[] = [];

  let order1Number = `ORD-ADM-1-${suffix}`;
  let order2Number = `ORD-ADM-2-${suffix}`;
  let order3Number = `ORD-ADM-3-${suffix}`;
  let order4Number = `ORD-ADM-4-${suffix}`;

  let payRef2 = `MIDTRANS-REF-${suffix}`;

  try {
    console.log("--- 0. Setup Fixtures ---");

    const category =
      (await prisma.category.findFirst()) ||
      (await prisma.category.create({
        data: { name: `Cat Admin Pay ${suffix}`, slug: `cat-adm-${suffix}` },
      }));

    const product = await prisma.product.create({
      data: {
        name: `Dupa Sandalwood Admin ${suffix}`,
        slug: `dupa-adm-${suffix}`,
        description: "Dupa pengujian admin payment dashboard",
        category_id: category.id,
        is_active: true,
      },
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        product_id: product.id,
        name: "Standard Pack",
        sku: `SKU-ADM-${suffix}`,
        price: 25000,
        stock: 50,
        is_active: true,
      },
    });
    variantId = variant.id;

    const customer = await prisma.profile.create({
      data: {
        user_id: `user-adm-${suffix}`,
        full_name: `Customer Admin Dash ${suffix}`,
        email: `adm.dash.${suffix}@example.com`,
        whatsapp_number: "081211223344",
        role: "customer",
      },
    });
    customerId = customer.id;

    const addressSnapshot = {
      recipient_name: "Customer Admin Dash",
      recipient_phone: "081211223344",
      city: "Denpasar",
      province: "Bali",
    };

    // Fixture 1: Order Paid (100.000)
    const o1 = await prisma.order.create({
      data: {
        order_number: order1Number,
        customer_id: customer.id,
        status: "paid",
        subtotal: 85000,
        shipping_cost: 15000,
        discount: 0,
        total: 100000,
        address_snapshot: addressSnapshot,
      },
    });
    orderIds.push(o1.id);

    const p1 = await prisma.payment.create({
      data: {
        order_id: o1.id,
        provider: "mock",
        provider_payment_id: `MOCK-P1-${suffix}`,
        payment_method: "QRIS",
        amount: 100000,
        currency: "IDR",
        status: PaymentStatus.paid,
        paid_at: new Date(),
      },
    });
    paymentIds.push(p1.id);

    // Fixture 2: Order Pending (75.000)
    const o2 = await prisma.order.create({
      data: {
        order_number: order2Number,
        customer_id: customer.id,
        status: "pending",
        subtotal: 60000,
        shipping_cost: 15000,
        discount: 0,
        total: 75000,
        address_snapshot: addressSnapshot,
      },
    });
    orderIds.push(o2.id);

    const p2 = await prisma.payment.create({
      data: {
        order_id: o2.id,
        provider: "midtrans",
        provider_payment_id: payRef2,
        payment_method: "bca_va",
        amount: 75000,
        currency: "IDR",
        status: PaymentStatus.pending_payment,
      },
    });
    paymentIds.push(p2.id);

    // Fixture 3: Order Needs Review (50.000)
    const o3 = await prisma.order.create({
      data: {
        order_number: order3Number,
        customer_id: customer.id,
        status: "pending",
        subtotal: 40000,
        shipping_cost: 10000,
        discount: 0,
        total: 50000,
        address_snapshot: addressSnapshot,
      },
    });
    orderIds.push(o3.id);

    const p3 = await prisma.payment.create({
      data: {
        order_id: o3.id,
        provider: "xendit",
        provider_payment_id: `XENDIT-P3-${suffix}`,
        payment_method: "QRIS",
        amount: 50000,
        currency: "IDR",
        status: PaymentStatus.needs_review,
        failure_reason: "Amount mismatch detected",
      },
    });
    paymentIds.push(p3.id);

    // Fixture 4: Order Expired (30.000)
    const o4 = await prisma.order.create({
      data: {
        order_number: order4Number,
        customer_id: customer.id,
        status: "pending",
        subtotal: 20000,
        shipping_cost: 10000,
        discount: 0,
        total: 30000,
        address_snapshot: addressSnapshot,
      },
    });
    orderIds.push(o4.id);

    const p4 = await prisma.payment.create({
      data: {
        order_id: o4.id,
        provider: "mock",
        provider_payment_id: `MOCK-P4-${suffix}`,
        payment_method: "gopay",
        amount: 30000,
        currency: "IDR",
        status: PaymentStatus.expired,
      },
    });
    paymentIds.push(p4.id);

    assert(paymentIds.length === 4, "4 Fixtures Payment berhasil disiapkan");

    // ------------------------------------------------------------------
    // Test 1: Non-Admin Rejection
    // ------------------------------------------------------------------
    console.log("\n--- 1. Test Non-Admin Rejection ---");
    process.env.TEST_ADMIN_BYPASS = "false";
    const unauthRes = await getAdminPaymentsList();
    assert(unauthRes.success === false, "Akses ditolak jika bukan sesi admin");
    assert(unauthRes.error?.includes("Akses ditolak"), "Pesan error menyatakan penolakan akses");
    process.env.TEST_ADMIN_BYPASS = "true";

    // ------------------------------------------------------------------
    // Test 2: Fetch All Payments with Pagination & Metrics
    // ------------------------------------------------------------------
    console.log("\n--- 2. Test Fetch All Payments with Pagination & Metrics ---");
    const allRes = await getAdminPaymentsList({ page: 1, limit: 10 });
    assert(allRes.success === true, "getAdminPaymentsList berhasil mengambil data");
    assert(allRes.data.length >= 4, "Menampilkan minimal 4 data pembayaran");
    assert(allRes.total >= 4, "Total data transaksi terhitung akurat");
    assert(allRes.metrics.paidCount >= 1, "Metrics paidCount menghitung transaksi lunas");
    assert(allRes.metrics.totalRevenue >= 100000, "Metrics totalRevenue menghitung total omzet lunas");
    assert(allRes.metrics.needsReviewCount >= 1, "Metrics needsReviewCount menghitung status needs_review");

    // ------------------------------------------------------------------
    // Test 3: Filter Status "paid"
    // ------------------------------------------------------------------
    console.log("\n--- 3. Test Filter by Status 'paid' ---");
    const paidRes = await getAdminPaymentsList({ status: "paid" });
    assert(paidRes.success === true, "Filter status 'paid' berhasil");
    assert(paidRes.data.every((p: any) => p.status === "paid"), "Semua data yang dikembalikan berstatus 'paid'");
    assert(paidRes.data.some((p: any) => p.id === p1.id), "Data p1 (lunas) ditemukan dalam hasil filter");

    // ------------------------------------------------------------------
    // Test 4: Filter Status "needs_review"
    // ------------------------------------------------------------------
    console.log("\n--- 4. Test Filter by Status 'needs_review' ---");
    const reviewRes = await getAdminPaymentsList({ status: "needs_review" });
    assert(reviewRes.success === true, "Filter status 'needs_review' berhasil");
    assert(reviewRes.data.every((p: any) => p.status === "needs_review"), "Semua data yang dikembalikan berstatus 'needs_review'");
    assert(reviewRes.data.some((p: any) => p.id === p3.id), "Data p3 (needs_review) ditemukan dalam hasil filter");

    // ------------------------------------------------------------------
    // Test 5: Search by Order Number
    // ------------------------------------------------------------------
    console.log("\n--- 5. Test Search by Order Number ---");
    const searchOrderRes = await getAdminPaymentsList({ search: order1Number });
    assert(searchOrderRes.success === true, "Search order_number berhasil");
    assert(searchOrderRes.data.length >= 1, "Menemukan transaksi terkait order");
    assert(searchOrderRes.data[0].order?.order_number === order1Number, "Nomor pesanan cocok persis");

    // ------------------------------------------------------------------
    // Test 6: Search by Customer Name
    // ------------------------------------------------------------------
    console.log("\n--- 6. Test Search by Customer Name ---");
    const searchCustRes = await getAdminPaymentsList({ search: `Customer Admin Dash ${suffix}` });
    assert(searchCustRes.success === true, "Search customer name berhasil");
    assert(searchCustRes.data.length === 4, "Menemukan seluruh 4 transaksi milik customer uji");

    // ------------------------------------------------------------------
    // Test 7: Search by Provider Payment ID
    // ------------------------------------------------------------------
    console.log("\n--- 7. Test Search by Provider Payment ID ---");
    const searchRefRes = await getAdminPaymentsList({ search: payRef2 });
    assert(searchRefRes.success === true, "Search provider_payment_id berhasil");
    assert(searchRefRes.data.length === 1, "Menemukan tepat 1 transaksi dengan ID ref tersebut");
    assert(searchRefRes.data[0].provider_payment_id === payRef2, "Provider payment id cocok");

  } catch (error) {
    console.error("Critical Test Error:", error);
    failed++;
  } finally {
    console.log("\n--- 8. Cleanup Test Fixtures ---");
    try {
      for (const pId of paymentIds) {
        await prisma.payment.deleteMany({ where: { id: pId } });
      }
      for (const oId of orderIds) {
        await prisma.order.deleteMany({ where: { id: oId } });
      }
      if (variantId) {
        await prisma.productVariant.deleteMany({ where: { id: variantId } });
      }
      if (productId) {
        await prisma.product.deleteMany({ where: { id: productId } });
      }
      if (customerId) {
        await prisma.profile.deleteMany({ where: { id: customerId } });
      }
      console.log("  ✓ Data fixtures berhasil dibersihkan.");
    } catch (cleanupError) {
      console.warn("  [WARN] Warning saat cleanup:", cleanupError);
    }

    console.log("\n=======================================================");
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log("=======================================================\n");

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runAdminPaymentsTests();
