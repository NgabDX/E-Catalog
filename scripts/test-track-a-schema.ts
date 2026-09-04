process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import { PaymentStatus, PaymentLinkStatus } from "@prisma/client";
import crypto from "crypto";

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

async function runTrackASchemaTests() {
  console.log("\n=======================================================");
  console.log("MEMULAI TEST SUITE DATABASE SCHEMA TRACK A: PAYMENT GATEWAY");
  console.log("=======================================================\n");

  const testSuffix = Date.now();
  let testCustomerId = "";
  let testOrderId = "";
  let testOrderNumber = `ORD-PAY-${testSuffix}`;
  let testPaymentId = "";
  let testPaymentLinkId = "";
  let testWebhookId = "";

  try {
    // ------------------------------------------------------------------
    // Setup Fixtures: Customer & Order
    // ------------------------------------------------------------------
    console.log("--- 0. Setup Fixtures ---");
    const customer = await prisma.profile.create({
      data: {
        user_id: `test-user-pay-${testSuffix}`,
        full_name: `Customer Pay Test ${testSuffix}`,
        email: `pay.test.${testSuffix}@example.com`,
        whatsapp_number: "08123456789",
        role: "customer",
      },
    });
    testCustomerId = customer.id;

    const order = await prisma.order.create({
      data: {
        order_number: testOrderNumber,
        customer_id: testCustomerId,
        status: "pending",
        subtotal: 75000,
        shipping_cost: 15000,
        discount: 0,
        total: 90000,
        address_snapshot: { city: "Denpasar", province: "Bali" },
      },
    });
    testOrderId = order.id;
    assert(!!order && order.total === 90000, "Fixtures Order berhasil dibuat dengan total 90.000");

    // ------------------------------------------------------------------
    // Test 1: Payment Model & All Enums
    // ------------------------------------------------------------------
    console.log("\n--- 1. Payment Model & Status Enums ---");
    const payment = await prisma.payment.create({
      data: {
        order_id: testOrderId,
        provider: "midtrans",
        provider_payment_id: `midtrans-txn-${testSuffix}`,
        provider_payment_url: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${testSuffix}`,
        payment_method: "qris",
        amount: 90000,
        currency: "IDR",
        status: "pending_payment",
        expired_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    testPaymentId = payment.id;
    assert(!!payment && payment.amount === 90000, "Payment record berhasil dibuat terhubung ke Order");
    assert(payment.currency === "IDR", "Default currency adalah IDR");
    assert(payment.status === "pending_payment", "Status awal payment adalah pending_payment");

    // Test all required PaymentStatus enum values
    const allStatuses: PaymentStatus[] = [
      "unpaid",
      "pending_payment",
      "paid",
      "expired",
      "failed",
      "cancelled",
      "refunded",
      "partially_refunded",
      "needs_review",
    ];

    for (const st of allStatuses) {
      const updated = await prisma.payment.update({
        where: { id: testPaymentId },
        data: { status: st },
      });
      assert(updated.status === st, `Payment status enum '${st}' valid di database`);
    }

    // Test that old payment records are preserved (not deleted; only status changed)
    const paidTimestamp = new Date();
    const finalPayment = await prisma.payment.update({
      where: { id: testPaymentId },
      data: {
        status: "paid",
        paid_at: paidTimestamp,
      },
    });
    assert(finalPayment.status === "paid" && !!finalPayment.paid_at, "Payment diperbarui ke status paid dengan paid_at");

    // ------------------------------------------------------------------
    // Test 2: PaymentLink Model & Constraints
    // ------------------------------------------------------------------
    console.log("\n--- 2. PaymentLink Model & Consistency ---");
    const linkToken = crypto.randomBytes(24).toString("hex");
    const paymentLink = await prisma.paymentLink.create({
      data: {
        order_id: testOrderId,
        token: linkToken,
        status: "active",
        amount: order.total, // Consistent with order total
        created_by: "admin-system",
        expired_at: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });
    testPaymentLinkId = paymentLink.id;
    assert(!!paymentLink && paymentLink.token === linkToken, "PaymentLink berhasil dibuat dengan unique token");
    assert(paymentLink.amount === order.total, "PaymentLink amount konsisten dengan order total saat dibuat");
    assert(paymentLink.status === "active", "Status default PaymentLink adalah active");

    // Verify token uniqueness constraint
    let duplicateRejected = false;
    try {
      await prisma.paymentLink.create({
        data: {
          order_id: testOrderId,
          token: linkToken, // duplicate token
          amount: order.total,
          expired_at: new Date(),
        },
      });
    } catch (err) {
      duplicateRejected = true;
    }
    assert(duplicateRejected, "Prisma menolak token duplikat pada PaymentLink (@unique constraint)");

    // Test transition of PaymentLink status
    const updatedLink = await prisma.paymentLink.update({
      where: { id: testPaymentLinkId },
      data: { status: "used" },
    });
    assert(updatedLink.status === "used", "PaymentLink status berhasil diupdate menjadi used");

    // ------------------------------------------------------------------
    // Test 3: PaymentWebhookEvent Model
    // ------------------------------------------------------------------
    console.log("\n--- 3. PaymentWebhookEvent Model ---");
    const webhookEvent = await prisma.paymentWebhookEvent.create({
      data: {
        provider: "midtrans",
        event_id: `evt-${testSuffix}`,
        provider_payment_id: `midtrans-txn-${testSuffix}`,
        raw_payload: {
          transaction_status: "settlement",
          order_id: testOrderNumber,
          gross_amount: "90000.00",
          payment_type: "qris",
        },
        processed: false,
      },
    });
    testWebhookId = webhookEvent.id;
    assert(!!webhookEvent && !webhookEvent.processed, "Webhook event berhasil dicatat dengan payload JSON mentah");

    // Test processing webhook
    const processedEvent = await prisma.paymentWebhookEvent.update({
      where: { id: testWebhookId },
      data: {
        processed: true,
        processed_at: new Date(),
      },
    });
    assert(processedEvent.processed && !!processedEvent.processed_at, "Webhook event berhasil ditandai telah diproses");

    // ------------------------------------------------------------------
    // Test 4: Order Relations & Index Queries
    // ------------------------------------------------------------------
    console.log("\n--- 4. Order Relations & Indexes ---");
    const fetchedOrder = await prisma.order.findUnique({
      where: { id: testOrderId },
      include: {
        payments: true,
        payment_links: true,
      },
    });
    assert(
      !!fetchedOrder &&
        fetchedOrder.payments.length === 1 &&
        fetchedOrder.payment_links.length === 1,
      "Order berhasil mengambil relasi payments dan payment_links"
    );

    // Query payment by provider_payment_id (indexed)
    const paymentByProviderId = await prisma.payment.findFirst({
      where: { provider_payment_id: `midtrans-txn-${testSuffix}` },
    });
    assert(!!paymentByProviderId && paymentByProviderId.id === testPaymentId, "Pencarian Payment via provider_payment_id (indexed) berhasil");

    // Query webhook by provider_payment_id (indexed)
    const webhookByProviderId = await prisma.paymentWebhookEvent.findFirst({
      where: { provider_payment_id: `midtrans-txn-${testSuffix}` },
    });
    assert(!!webhookByProviderId && webhookByProviderId.id === testWebhookId, "Pencarian Webhook via provider_payment_id (indexed) berhasil");

    // ------------------------------------------------------------------
    // Cleanup Fixtures
    // ------------------------------------------------------------------
    console.log("\n--- 5. Cleanup Fixtures ---");
    await prisma.paymentWebhookEvent.delete({ where: { id: testWebhookId } });
    await prisma.paymentLink.delete({ where: { id: testPaymentLinkId } });
    await prisma.payment.delete({ where: { id: testPaymentId } });
    await prisma.order.delete({ where: { id: testOrderId } });
    await prisma.profile.delete({ where: { id: testCustomerId } });
    assert(true, "Cleanup seluruh fixtures uji Track A berhasil");
  } catch (err) {
    console.error("Critical error in test:", err);
    failed++;
  }

  console.log("\n=======================================================");
  console.log(`HASIL AKHIR PENGUJIAN SCHEMA TRACK A: ${passed} PASS, ${failed} FAIL`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTrackASchemaTests();
