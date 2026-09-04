process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import {
  createPaymentLink,
  getPaymentLinkByToken,
  cancelPaymentLink,
  resendPaymentLink,
  processPaymentLinkPayment,
} from "../src/lib/actions/payment";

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

async function runPaymentLinkTests() {
  console.log("\n=======================================================");
  console.log("TEST SUITE: TRACK A PAYMENT LINK (E-CATALOG BALI BAGUS)");
  console.log("=======================================================\n");

  const suffix = Date.now();
  let customerId = "";
  let productId = "";
  let variantId = "";
  let orderId = "";
  let activeToken = "";
  let activeLinkId = "";

  try {
    console.log("--- 0. Setup Fixtures ---");

    const category = await prisma.category.findFirst() || await prisma.category.create({
      data: { name: `Test Category ${suffix}`, slug: `test-cat-${suffix}` }
    });

    const product = await prisma.product.create({
      data: {
        name: `Dupa Cendana Link Test ${suffix}`,
        slug: `dupa-cendana-link-${suffix}`,
        description: "Dupa aromaterapi untuk pengujian payment link",
        category_id: category.id,
        is_active: true,
      },
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        product_id: product.id,
        name: "Pack 50 Stick",
        sku: `DPA-LNK-${suffix}`,
        price: 35000,
        stock: 20,
        is_active: true,
      },
    });
    variantId = variant.id;

    const customer = await prisma.profile.create({
      data: {
        user_id: `user-link-${suffix}`,
        full_name: `Pelanggan Link Test ${suffix}`,
        email: `link.test.${suffix}@example.com`,
        whatsapp_number: "081298765432",
        role: "customer",
      },
    });
    customerId = customer.id;

    const order = await prisma.order.create({
      data: {
        order_number: `ORD-LNK-${suffix}`,
        customer_id: customer.id,
        status: "pending",
        subtotal: 70000,
        shipping_cost: 15000,
        discount: 0,
        total: 85000,
        address_snapshot: {
          recipient_name: "Wayan Test",
          recipient_phone: "081298765432",
          address_line: "Jl. Sunset Road No. 88",
          city: "Badung",
          province: "Bali",
          postal_code: "80361",
        },
        items: {
          create: [
            {
              product_id: product.id,
              variant_id: variant.id,
              product_name_snapshot: product.name,
              variant_name_snapshot: variant.name,
              sku_snapshot: variant.sku,
              price_snapshot: 35000,
              quantity: 2,
              line_total: 70000,
            },
          ],
        },
      },
    });
    orderId = order.id;

    assert(order.id, `Order berhasil dibuat: ${order.order_number}`);

    console.log("\n--- 1. Test createPaymentLink ---");
    const linkRes = await createPaymentLink(orderId, 24);
    assert(linkRes.success === true, "createPaymentLink berhasil");
    assert(typeof linkRes.token === "string" && linkRes.token.length === 64, "Token berupa hex crypto 64-karakter unguessable");
    assert(linkRes.paymentLink?.amount === 85000, "Amount link pembayaran sama persis dengan order.total (Rp 85.000)");
    assert(linkRes.paymentLink?.status === "active", "Status payment link awal adalah 'active'");
    activeToken = linkRes.token!;
    activeLinkId = linkRes.paymentLink!.id;

    console.log("\n--- 2. Test Auto-Supersede Previous Active Link ---");
    const linkRes2 = await createPaymentLink(orderId, 48);
    assert(linkRes2.success === true, "Pembuatan payment link kedua berhasil");
    
    const oldLink = await prisma.paymentLink.findUnique({ where: { id: activeLinkId } });
    assert(oldLink?.status === "cancelled", "Link sebelumnya otomatis berubah menjadi 'cancelled'");

    activeToken = linkRes2.token!;
    activeLinkId = linkRes2.paymentLink!.id;

    console.log("\n--- 3. Test getPaymentLinkByToken (Valid State) ---");
    const getRes = await getPaymentLinkByToken(activeToken);
    assert(getRes.code === "VALID", "getPaymentLinkByToken mengembalikan code VALID");
    assert(getRes.valid === true, "getPaymentLinkByToken valid = true");
    assert(getRes.order?.order_number === order.order_number, "Order number sesuai dengan pesanan");
    assert(getRes.order?.total === 85000, "Total order sesuai Rp 85.000");
    assert(getRes.order?.items?.length === 1, "Item snapshot terambil dengan benar");

    console.log("\n--- 4. Test getPaymentLinkByToken (NOT_FOUND) ---");
    const notFoundRes = await getPaymentLinkByToken("invalid-non-existent-token-12345");
    assert(notFoundRes.code === "NOT_FOUND", "Token tidak ditemukan mengembalikan code NOT_FOUND aman");

    console.log("\n--- 5. Test getPaymentLinkByToken (EXPIRED) ---");
    await prisma.paymentLink.update({
      where: { id: activeLinkId },
      data: { expired_at: new Date(Date.now() - 3600000) },
    });
    const expiredRes = await getPaymentLinkByToken(activeToken);
    assert(expiredRes.code === "EXPIRED", "Payment link dengan waktu kedaluwarsa lampau menghasilkan code EXPIRED");

    // Kembalikan ke active dan berikan durasi valid
    await prisma.paymentLink.update({
      where: { id: activeLinkId },
      data: { status: "active", expired_at: new Date(Date.now() + 86400000) },
    });

    console.log("\n--- 6. Test resendPaymentLink ---");
    const resendRes = await resendPaymentLink(activeLinkId);
    assert(resendRes.success === true, "resendPaymentLink berhasil");
    assert(typeof resendRes.whatsappUrl === "string" && resendRes.whatsappUrl.includes("wa.me"), "Menghasilkan link WhatsApp wa.me");
    assert(typeof resendRes.messageText === "string" && resendRes.messageText.includes("Rp 85.000"), "Pesan WhatsApp memuat nominal Rp 85.000 yang diformat");

    console.log("\n--- 7. Test cancelPaymentLink ---");
    const cancelRes = await cancelPaymentLink(activeLinkId);
    assert(cancelRes.success === true, "cancelPaymentLink berhasil");
    const linkCancelledCheck = await getPaymentLinkByToken(activeToken);
    assert(linkCancelledCheck.code === "LINK_CANCELLED", "Link yang dibatalkan mengembalikan code LINK_CANCELLED");

    const freshLink = await createPaymentLink(orderId, 24);
    assert(freshLink.success === true, "Membuat payment link baru pasca pembatalan");
    activeToken = freshLink.token!;
    activeLinkId = freshLink.paymentLink!.id;

    console.log("\n--- 8. Test Amount Mismatch Detection ---");
    await prisma.order.update({
      where: { id: orderId },
      data: { total: 95000, shipping_cost: 25000 },
    });

    const mismatchRes = await getPaymentLinkByToken(activeToken);
    assert(mismatchRes.code === "AMOUNT_MISMATCH", "Deteksi perubahan total pesanan mengembalikan code AMOUNT_MISMATCH");

    const linkAfterMismatch = await prisma.paymentLink.findUnique({ where: { id: activeLinkId } });
    assert(linkAfterMismatch?.status === "expired", "Link yang nominalnya tidak sesuai otomatis di-mark expired");

    await prisma.order.update({
      where: { id: orderId },
      data: { total: 85000, shipping_cost: 15000 },
    });
    const finalLink = await createPaymentLink(orderId, 24);
    activeToken = finalLink.token!;
    activeLinkId = finalLink.paymentLink!.id;

    console.log("\n--- 9. Test processPaymentLinkPayment (Simulated Gateway) ---");
    const initialVariant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    const initialStock = initialVariant?.stock || 0;

    const payRes = await processPaymentLinkPayment(activeToken, "QRIS (BCA / Gopay / OVO)");
    assert(payRes.success === true, "processPaymentLinkPayment berhasil diproses");

    const usedLink = await prisma.paymentLink.findUnique({ where: { id: activeLinkId } });
    assert(usedLink?.status === "used", "PaymentLink berubah status menjadi 'used'");

    const paidOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true, status_histories: true },
    });
    assert(paidOrder?.status === "paid", "Status pesanan berubah menjadi 'paid'");
    assert(paidOrder?.payment_verified_at !== null, "Order payment_verified_at terisi otomatis");
    assert(paidOrder?.payment_method?.includes("PAYMENT_LINK"), "Order payment_method tercatat sebagai PAYMENT_LINK");

    assert(paidOrder?.payments.length === 1, "Record Payment online berhasil dibuat");
    const paymentRecord = paidOrder?.payments[0];
    assert(paymentRecord?.status === "paid", "Status record Payment adalah 'paid'");
    assert(paymentRecord?.amount === 85000, "Nominal Payment record adalah Rp 85.000");
    assert(paymentRecord?.provider === "payment_link_gateway", "Provider tercatat sebagai 'payment_link_gateway'");

    const historyFound = paidOrder?.status_histories.some(
      (h) => h.to_status === "paid" && h.note?.includes("Payment Link")
    );
    assert(historyFound, "OrderStatusHistory mencatat perubahan status ke paid via link pembayaran");

    const updatedVariant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    assert(
      updatedVariant?.stock === initialStock - 2,
      `Stok berkurang tepat 2 unit (dari ${initialStock} ke ${updatedVariant?.stock})`
    );

    const movement = await prisma.stockMovement.findFirst({
      where: { variant_id: variantId, order_id: orderId },
    });
    assert(movement !== null, "StockMovement tercatat dengan referensi order_id yang valid");
    assert(movement?.quantity === 2 && movement?.type === "deduction", "StockMovement quantity tercatat 2 deduction");

    console.log("\n--- 10. Test Double Payment Protection ---");
    const doublePayRes = await processPaymentLinkPayment(activeToken, "BCA Virtual Account");
    assert(doublePayRes.success === false, "Pembayaran kedua untuk link yang sama ditolak");

    const checkPaidToken = await getPaymentLinkByToken(activeToken);
    assert(checkPaidToken.code === "ALREADY_PAID", "getPaymentLinkByToken mengembalikan code ALREADY_PAID");

  } catch (error) {
    console.error("Critical Test Error:", error);
    failed++;
  } finally {
    console.log("\n--- 11. Cleanup Test Fixtures ---");
    try {
      if (orderId) {
        await prisma.stockMovement.deleteMany({ where: { order_id: orderId } });
        await prisma.payment.deleteMany({ where: { order_id: orderId } });
        await prisma.paymentLink.deleteMany({ where: { order_id: orderId } });
        await prisma.orderStatusHistory.deleteMany({ where: { order_id: orderId } });
        await prisma.orderItem.deleteMany({ where: { order_id: orderId } });
        await prisma.order.delete({ where: { id: orderId } });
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
    console.log("=======================================================");

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runPaymentLinkTests();
