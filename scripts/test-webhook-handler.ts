process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import { processWebhookEvent } from "../src/lib/payments/webhook-service";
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

async function runWebhookTests() {
  console.log("\n=======================================================");
  console.log("TEST SUITE: WEBHOOK HANDLER PAYMENT GATEWAY (TRACK A FASE 4)");
  console.log("=======================================================\n");

  const suffix = Date.now();
  let customerId = "";
  let productId = "";
  let variantId = "";
  let orderId = "";
  let paymentId = "";
  let order2Id = "";
  let payment2Id = "";
  const providerPaymentId = `MOCK-TRX-${suffix}`;
  const providerPaymentId2 = `MOCK-TRX-EXPIRED-${suffix}`;

  try {
    console.log("--- 0. Setup Fixtures ---");

    const category =
      (await prisma.category.findFirst()) ||
      (await prisma.category.create({
        data: { name: `Test Category ${suffix}`, slug: `cat-wh-${suffix}` },
      }));

    const product = await prisma.product.create({
      data: {
        name: `Dupa Gaharu Webhook Test ${suffix}`,
        slug: `dupa-webhook-${suffix}`,
        description: "Dupa aromaterapi untuk pengujian webhook handler",
        category_id: category.id,
        is_active: true,
      },
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        product_id: product.id,
        name: "Box 100 Stick",
        sku: `SKU-WH-${suffix}`,
        price: 50000,
        stock: 15,
        is_active: true,
      },
    });
    variantId = variant.id;

    const customer = await prisma.profile.create({
      data: {
        user_id: `user-wh-${suffix}`,
        full_name: `Pelanggan Webhook ${suffix}`,
        email: `webhook.${suffix}@example.com`,
        whatsapp_number: "081234567890",
        role: "customer",
      },
    });
    customerId = customer.id;

    const defaultAddressSnapshot = {
      recipient_name: "Pelanggan Webhook Test",
      recipient_phone: "081234567890",
      address_line: "Jl. Teuku Umar No. 10",
      city: "Denpasar",
      province: "Bali",
      postal_code: "80113",
    };

    // Order 1 (untuk test valid payment, mismatch, idempotency)
    const order = await prisma.order.create({
      data: {
        order_number: `ORD-WH-${suffix}`,
        customer_id: customer.id,
        status: "pending",
        subtotal: 100000,
        shipping_cost: 15000,
        discount: 0,
        total: 115000,
        address_snapshot: defaultAddressSnapshot,
        items: {
          create: [
            {
              product_id: product.id,
              variant_id: variant.id,
              product_name_snapshot: product.name,
              variant_name_snapshot: variant.name,
              sku_snapshot: variant.sku,
              price_snapshot: 50000,
              quantity: 2,
              line_total: 100000,
            },
          ],
        },
      },
    });
    orderId = order.id;

    // Payment 1
    const payment = await prisma.payment.create({
      data: {
        order_id: order.id,
        provider: "mock",
        provider_payment_id: providerPaymentId,
        amount: 115000,
        currency: "IDR",
        status: "pending_payment",
      },
    });
    paymentId = payment.id;

    // PaymentLink 1
    await prisma.paymentLink.create({
      data: {
        order_id: order.id,
        token: `token-wh-test-${suffix}`,
        amount: 115000,
        status: "active",
        expired_at: new Date(Date.now() + 86400000),
      },
    });

    // Order 2 & Payment 2 (untuk test expired/failed status)
    const order2 = await prisma.order.create({
      data: {
        order_number: `ORD-WH-EXP-${suffix}`,
        customer_id: customer.id,
        status: "pending",
        subtotal: 50000,
        shipping_cost: 10000,
        discount: 0,
        total: 60000,
        address_snapshot: defaultAddressSnapshot,
        items: {
          create: [
            {
              product_id: product.id,
              variant_id: variant.id,
              product_name_snapshot: product.name,
              variant_name_snapshot: variant.name,
              sku_snapshot: variant.sku,
              price_snapshot: 50000,
              quantity: 1,
              line_total: 50000,
            },
          ],
        },
      },
    });
    order2Id = order2.id;

    const payment2 = await prisma.payment.create({
      data: {
        order_id: order2.id,
        provider: "mock",
        provider_payment_id: providerPaymentId2,
        amount: 60000,
        currency: "IDR",
        status: "pending_payment",
      },
    });
    payment2Id = payment2.id;

    assert(order.id && payment.id, "Fixtures Order & Payment berhasil disiapkan");

    // ------------------------------------------------------------------
    // Test 1: Provider Tidak Didukung (400 Bad Request)
    // ------------------------------------------------------------------
    console.log("\n--- 1. Test Unsupported Provider ---");
    const unsupportedRes = await processWebhookEvent({
      provider: "bitcoin_wallet",
      rawBody: JSON.stringify({ any: "data" }),
      headers: new Headers(),
    });
    assert(unsupportedRes.success === false, "Provider tidak dikenal ditolak");
    assert(unsupportedRes.statusCode === 400, "Mengembalikan HTTP status 400 Bad Request");

    // ------------------------------------------------------------------
    // Test 2: Payload JSON Rusak / Invalid (400 Bad Request)
    // ------------------------------------------------------------------
    console.log("\n--- 2. Test Invalid JSON Body ---");
    const invalidJsonRes = await processWebhookEvent({
      provider: "mock",
      rawBody: "{ invalid json format...",
      headers: new Headers(),
    });
    assert(invalidJsonRes.success === false, "JSON payload tidak valid ditolak");
    assert(invalidJsonRes.statusCode === 400, "Mengembalikan HTTP status 400 Bad Request");

    // ------------------------------------------------------------------
    // Test 3: Signature Verification (401 Unauthorized)
    // ------------------------------------------------------------------
    console.log("\n--- 3. Test Signature Verification (Reject Invalid) ---");
    const badSigHeaders = new Headers();
    badSigHeaders.set("x-mock-signature", "definitely-fake-signature-12345");
    const badSigRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        provider_payment_id: providerPaymentId,
        amount: 115000,
        status: "PAID",
      }),
      headers: badSigHeaders,
    });
    assert(badSigRes.success === false, "Signature palsu berhasil ditolak");
    assert(badSigRes.statusCode === 401, "Mengembalikan HTTP status 401 Unauthorized");

    // Verifikasi error dicatat di PaymentWebhookEvent
    const loggedBadSig = await prisma.paymentWebhookEvent.findFirst({
      where: { provider: "mock", provider_payment_id: providerPaymentId },
      orderBy: { created_at: "desc" },
    });
    assert(
      loggedBadSig?.error_message?.toLowerCase().includes("signature"),
      "Audit trail mencatat log penolakan signature"
    );

    // ------------------------------------------------------------------
    // Test 4: Payment Not Found (404 Not Found)
    // ------------------------------------------------------------------
    console.log("\n--- 4. Test Payment Not Found (404) ---");
    const validHeaders = new Headers();
    validHeaders.set("x-mock-signature", "valid-test-signature");

    const notFoundRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        provider_payment_id: "NON-EXISTENT-TRANSACTION-99999",
        amount: 115000,
        status: "PAID",
      }),
      headers: validHeaders,
    });
    assert(notFoundRes.success === false, "Transaksi fiktif ditolak");
    assert(notFoundRes.statusCode === 404, "Mengembalikan HTTP status 404 Not Found");

    // ------------------------------------------------------------------
    // Test 5: Amount Mismatch Detection (Needs Review, No Mark Paid)
    // ------------------------------------------------------------------
    console.log("\n--- 5. Test Amount Mismatch (Flagged as needs_review) ---");
    // Seharusnya 115.000, tapi webhook mengirim 75.000
    const mismatchRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        provider_payment_id: providerPaymentId,
        order_id: orderId,
        amount: 75000, // Sengaja kurang
        status: "PAID",
      }),
      headers: validHeaders,
    });
    assert(mismatchRes.success === false, "Amount mismatch ditolak dari pemrosesan sukses");
    assert(mismatchRes.statusCode === 422, "Mengembalikan HTTP status 422 Unprocessable Entity");
    assert(mismatchRes.status === PaymentStatus.needs_review, "Response status adalah needs_review");

    // Verifikasi Payment.status di database berubah jadi needs_review
    const flaggedPayment = await prisma.payment.findUnique({ where: { id: paymentId } });
    assert(flaggedPayment?.status === PaymentStatus.needs_review, "Payment.status di database menjadi 'needs_review'");
    assert(flaggedPayment?.failure_reason?.includes("tidak cocok"), "failure_reason mencatat rincian selisih nominal");

    // Verifikasi Order TIDAK berubah menjadi paid
    const pendingOrderCheck = await prisma.order.findUnique({ where: { id: orderId } });
    assert(pendingOrderCheck?.status === "pending", "Order status TETAP 'pending' dan TIDAK ditandai lunas");

    // Kembalikan status payment ke pending_payment untuk test berikutnya
    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.pending_payment, failure_reason: null },
    });

    // ------------------------------------------------------------------
    // Test 6: Successful Payment (Full Webhook Processing)
    // ------------------------------------------------------------------
    console.log("\n--- 6. Test Successful Payment Flow (PAID) ---");
    const initialVariant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    const initialStock = initialVariant?.stock || 0;
    const testEventId = `EVT-SUCCESS-${suffix}`;

    const successRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        event_id: testEventId,
        provider_payment_id: providerPaymentId,
        order_id: orderId,
        amount: 115000, // Tepat sesuai order total
        status: "PAID",
        payment_method: "BCA Virtual Account",
      }),
      headers: validHeaders,
    });

    assert(successRes.success === true, "processWebhookEvent berhasil diproses");
    assert(successRes.statusCode === 200, "Mengembalikan HTTP status 200 OK");
    assert(successRes.status === PaymentStatus.paid, "Status pembayaran adalah 'paid'");

    // Verifikasi Payment record di database
    const paidPayment = await prisma.payment.findUnique({ where: { id: paymentId } });
    assert(paidPayment?.status === PaymentStatus.paid, "Payment.status di database diperbarui menjadi 'paid'");
    assert(paidPayment?.paid_at !== null, "Payment.paid_at terisi tanggal konfirmasi");
    assert(paidPayment?.payment_method === "BCA Virtual Account", "Metode bayar disimpan sesuai webhook");

    // Verifikasi Order di database
    const paidOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { status_histories: true, payment_links: true },
    });
    assert(paidOrder?.status === "paid", "Order status berubah menjadi 'paid'");
    assert(paidOrder?.payment_verified_at !== null, "Order payment_verified_at terisi");
    assert(paidOrder?.payment_verified_by?.includes("Webhook"), "Order payment_verified_by mencatat 'System Webhook'");

    // Verifikasi OrderStatusHistory tercatat
    const historyEntry = paidOrder?.status_histories.find(
      (h) => h.to_status === "paid" && h.note?.includes("Webhook")
    );
    assert(historyEntry !== undefined, "OrderStatusHistory mencatat transisi status ke paid via Webhook");

    // Verifikasi PaymentLink berubah menjadi used
    const usedLink = paidOrder?.payment_links.find((l) => l.status === "used");
    assert(usedLink !== undefined, "PaymentLink aktif terkait otomatis diubah menjadi 'used'");

    // Verifikasi Pengurangan Stok & StockMovement (Fase 3/4)
    const updatedVariant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    assert(
      updatedVariant?.stock === initialStock - 2,
      `Stok berkurang tepat 2 unit (dari ${initialStock} ke ${updatedVariant?.stock})`
    );

    const movement = await prisma.stockMovement.findFirst({
      where: { order_id: orderId, variant_id: variantId },
    });
    assert(movement !== null, "StockMovement dibuat dengan referensi order_id");
    assert(movement?.type === "deduction", "StockMovement bertipe 'deduction'");
    assert(movement?.quantity === 2, "StockMovement kuantitas tercatat 2");

    // ------------------------------------------------------------------
    // Test 7: Idempotency (Duplicate Webhook Call)
    // ------------------------------------------------------------------
    console.log("\n--- 7. Test Idempotency (Duplicate Event Processing) ---");
    const duplicateRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        event_id: testEventId, // Event ID yang sama persis
        provider_payment_id: providerPaymentId,
        order_id: orderId,
        amount: 115000,
        status: "PAID",
      }),
      headers: validHeaders,
    });

    assert(duplicateRes.success === true, "Webhook duplikat direspon sukses");
    assert(duplicateRes.statusCode === 200, "Mengembalikan HTTP status 200 OK");
    assert(duplicateRes.isDuplicate === true, "Flag isDuplicate bernilai true");

    // Verifikasi stok TIDAK dipotong untuk kedua kalinya
    const stockAfterDuplicate = await prisma.productVariant.findUnique({ where: { id: variantId } });
    assert(
      stockAfterDuplicate?.stock === updatedVariant?.stock,
      "Stok produk TIDAK terpotong ganda saat webhook idempotent dipanggil ulang"
    );

    // ------------------------------------------------------------------
    // Test 8: Failed / Expired Event Handling
    // ------------------------------------------------------------------
    console.log("\n--- 8. Test Failed / Expired Event Handling ---");
    const expiredRes = await processWebhookEvent({
      provider: "mock",
      rawBody: JSON.stringify({
        event_id: `EVT-EXP-${suffix}`,
        provider_payment_id: providerPaymentId2,
        order_id: order2Id,
        amount: 60000,
        status: "EXPIRED",
        failure_reason: "Waktu pembayaran telah habis (expired)",
      }),
      headers: validHeaders,
    });

    assert(expiredRes.success === true, "Event expired diproses aman");
    assert(expiredRes.status === PaymentStatus.expired, "Status ter-mapping ke 'expired'");

    // Verifikasi Payment2 berubah jadi expired
    const expiredPayment = await prisma.payment.findUnique({ where: { id: payment2Id } });
    assert(expiredPayment?.status === PaymentStatus.expired, "Payment2.status di database adalah 'expired'");
    assert(expiredPayment?.failure_reason?.includes("expired"), "failure_reason mencatat alasan kedaluwarsa");

    // Verifikasi Order2 TIDAK berubah jadi paid
    const order2Check = await prisma.order.findUnique({ where: { id: order2Id } });
    assert(order2Check?.status === "pending", "Order2 tetap berstatus 'pending' (tidak diubah menjadi paid)");

    // ------------------------------------------------------------------
    // Test 9: Midtrans & Xendit Adapters Unit Test
    // ------------------------------------------------------------------
    console.log("\n--- 9. Test Multi-Provider Adapter Parsing & Mapping ---");
    const midtransRes = await processWebhookEvent({
      provider: "midtrans",
      rawBody: JSON.stringify({
        order_id: orderId,
        transaction_id: `MIDTRANS-TRX-${suffix}`,
        gross_amount: "115000.00",
        transaction_status: "settlement",
        payment_type: "gopay",
      }),
      headers: validHeaders,
    });
    // Di test environment, payment record dicari via orderId
    assert(midtransRes.statusCode === 200, "Adapter Midtrans berhasil memproses status settlement");

    const xenditRes = await processWebhookEvent({
      provider: "xendit",
      rawBody: JSON.stringify({
        id: `XENDIT-TRX-${suffix}`,
        external_id: orderId,
        amount: 115000,
        status: "COMPLETED",
        payment_method: "QRIS",
      }),
      headers: validHeaders,
    });
    assert(xenditRes.statusCode === 200, "Adapter Xendit berhasil memproses status COMPLETED");

  } catch (error) {
    console.error("Critical Test Error:", error);
    failed++;
  } finally {
    console.log("\n--- 10. Cleanup Test Fixtures ---");
    try {
      if (orderId) {
        await prisma.stockMovement.deleteMany({ where: { order_id: orderId } });
        await prisma.payment.deleteMany({ where: { order_id: orderId } });
        await prisma.paymentLink.deleteMany({ where: { order_id: orderId } });
        await prisma.orderStatusHistory.deleteMany({ where: { order_id: orderId } });
        await prisma.orderItem.deleteMany({ where: { order_id: orderId } });
        await prisma.order.delete({ where: { id: orderId } });
      }
      if (order2Id) {
        await prisma.stockMovement.deleteMany({ where: { order_id: order2Id } });
        await prisma.payment.deleteMany({ where: { order_id: order2Id } });
        await prisma.paymentLink.deleteMany({ where: { order_id: order2Id } });
        await prisma.orderStatusHistory.deleteMany({ where: { order_id: order2Id } });
        await prisma.orderItem.deleteMany({ where: { order_id: order2Id } });
        await prisma.order.delete({ where: { id: order2Id } });
      }
      if (variantId) {
        await prisma.stockMovement.deleteMany({ where: { variant_id: variantId } });
        await prisma.productVariant.delete({ where: { id: variantId } });
      }
      if (productId) {
        await prisma.product.delete({ where: { id: productId } });
      }
      if (customerId) {
        await prisma.profile.delete({ where: { id: customerId } });
      }
      console.log("  ✓ Data fixtures berhasil dibersihkan.");
    } catch (cleanupError) {
      console.warn("  [WARN] Warning saat membersihkan fixture:", cleanupError);
    }

    console.log("\n=======================================================");
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log("=======================================================\n");

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runWebhookTests();
