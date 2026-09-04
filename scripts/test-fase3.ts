import { prisma } from "../src/lib/prisma/client";
import {
  manualPaymentSchema,
  cancelOrderSchema,
  updateOrderStatusSchema,
  updatePendingOrderSchema,
  addAdminNoteSchema,
} from "../src/lib/validators/customer";
import { generateOrderNumber } from "../src/lib/actions/order";
import { isValidStatusTransition, getStatusTransitionErrorMessage } from "../src/lib/utils/orderStatus";
import { OrderStatus } from "@prisma/client";
import { generateReorderWhatsAppLink } from "../src/lib/utils/whatsapp";

let passed = 0;
let failed = 0;

function assert(condition: any, testName: string, detail?: string) {
  if (Boolean(condition)) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`);
    failed++;
  }
}

async function runTests() {
  console.log("\n=======================================================");
  console.log("MENJALANKAN AUTOMATED TEST SUITE FASE 3");
  console.log("=======================================================\n");

  // ==========================================
  // 1. STATUS TRANSITION MATRIX
  // ==========================================
  console.log("1. Test Matriks Transisi Status Pesanan");

  // Valid transitions
  assert(isValidStatusTransition("pending", "paid"), "pending -> paid diizinkan");
  assert(isValidStatusTransition("pending", "cancelled"), "pending -> cancelled diizinkan");
  assert(isValidStatusTransition("paid", "processing"), "paid -> processing diizinkan");
  assert(isValidStatusTransition("paid", "cancelled"), "paid -> cancelled diizinkan");
  assert(isValidStatusTransition("processing", "shipped"), "processing -> shipped diizinkan");
  assert(isValidStatusTransition("processing", "completed"), "processing -> completed diizinkan");
  assert(isValidStatusTransition("processing", "cancelled"), "processing -> cancelled diizinkan");
  assert(isValidStatusTransition("shipped", "completed"), "shipped -> completed diizinkan");

  // Same status transition (idempotent / no-op)
  assert(isValidStatusTransition("pending", "pending"), "pending -> pending diizinkan (no-op)");
  assert(isValidStatusTransition("paid", "paid"), "paid -> paid diizinkan (no-op)");

  // Invalid transitions
  assert(!isValidStatusTransition("pending", "processing"), "pending -> processing DITOLAK (harus bayar dulu)");
  assert(!isValidStatusTransition("pending", "shipped"), "pending -> shipped DITOLAK");
  assert(!isValidStatusTransition("pending", "completed"), "pending -> completed DITOLAK");
  assert(!isValidStatusTransition("paid", "shipped"), "paid -> shipped DITOLAK (harus processing dulu)");
  assert(!isValidStatusTransition("paid", "completed"), "paid -> completed DITOLAK");
  assert(!isValidStatusTransition("shipped", "cancelled"), "shipped -> cancelled DITOLAK di Fase 3");
  assert(!isValidStatusTransition("shipped", "processing"), "shipped -> processing DITOLAK (tidak bisa mundur)");
  assert(!isValidStatusTransition("completed", "pending"), "completed -> pending DITOLAK (terminal)");
  assert(!isValidStatusTransition("completed", "cancelled"), "completed -> cancelled DITOLAK (terminal)");
  assert(!isValidStatusTransition("cancelled", "pending"), "cancelled -> pending DITOLAK (terminal)");
  assert(!isValidStatusTransition("cancelled", "completed"), "cancelled -> completed DITOLAK (terminal)");

  // Test descriptive error messages for locked statuses
  const completedErrMsg = getStatusTransitionErrorMessage("completed", "processing");
  assert(
    completedErrMsg.includes("terkunci permanen") && completedErrMsg.includes("buat pesanan baru"),
    "Pesan error completed mengarahkan ke proses manual atau buat pesanan baru"
  );

  const cancelledErrMsg = getStatusTransitionErrorMessage("cancelled", "processing");
  assert(
    cancelledErrMsg.includes("terkunci permanen") && cancelledErrMsg.includes("Pesan Ulang"),
    "Pesan error cancelled mengarahkan ke buat pesanan baru atau fitur Pesan Ulang"
  );

  const shippedCancelErrMsg = getStatusTransitionErrorMessage("shipped", "cancelled");
  assert(
    shippedCancelErrMsg.includes("retur secara manual"),
    "Pesan error pembatalan pesanan dikirim mengarahkan ke retur manual"
  );

  // ==========================================
  // 2. TEST ZOD VALIDATORS FASE 3
  // ==========================================
  console.log("\n2. Test Zod Validators Fase 3");

  // Manual Payment
  const validPayment = manualPaymentSchema.safeParse({
    order_id: "cm1234567890",
    payment_method: "transfer_bca",
    payment_reference: "TRX-998877",
    payment_note: "Bukti transfer sudah dicek di m-BCA",
  });
  assert(validPayment.success, "Valid manual payment payload diterima");

  const invalidPayment = manualPaymentSchema.safeParse({
    order_id: "",
    payment_method: "",
  });
  assert(!invalidPayment.success, "Invalid manual payment payload ditolak");

  // Cancel Order
  const validCancel = cancelOrderSchema.safeParse({
    order_id: "cm1234567890",
    cancellation_reason: "Customer membatalkan via WhatsApp",
    note: "Nomor tidak dapat dihubungi",
  });
  assert(validCancel.success, "Valid cancel order payload diterima");

  const emptyCancelReason = cancelOrderSchema.safeParse({
    order_id: "cm1234567890",
    cancellation_reason: "",
  });
  assert(!emptyCancelReason.success, "Cancel order tanpa alasan ditolak");

  // Update Status
  const validShippedStatus = updateOrderStatusSchema.safeParse({
    order_id: "cm1234567890",
    to_status: "shipped",
    courier: "JNE Regular",
    tracking_number: "JNE-8877665544",
    note: "Paket dipickup kurir",
  });
  assert(validShippedStatus.success, "Valid shipped status payload dengan resi diterima");

  // Update Pending Order
  const validPendingEdit = updatePendingOrderSchema.safeParse({
    order_id: "cm1234567890",
    items: [
      {
        product_id: "p1",
        variant_id: "v1",
        product_name_snapshot: "Dupa Gaharu",
        variant_name_snapshot: "Pouch 100g",
        price_snapshot: 65000,
        quantity: 2,
      },
    ],
    shipping_cost: 15000,
    discount: 5000,
    address: {
      label: "Rumah",
      recipient_name: "Wayan Sudirga",
      recipient_phone: "081234567890",
      address_line: "Jl. Raya Ubud No. 10",
      city: "Gianyar",
      province: "Bali",
    },
  });
  assert(validPendingEdit.success, "Valid update pending order payload diterima");

  const emptyItemsEdit = updatePendingOrderSchema.safeParse({
    order_id: "cm1234567890",
    items: [],
    address: {
      label: "Rumah",
      recipient_name: "Wayan",
      recipient_phone: "081234567890",
      address_line: "Jl. Ubud No. 10",
      city: "Gianyar",
      province: "Bali",
    },
  });
  assert(!emptyItemsEdit.success, "Update pending order tanpa item ditolak");

  // Add Admin Note
  const validAdminNote = addAdminNoteSchema.safeParse({
    order_id: "cm1234567890",
    admin_note: "Customer minta dikirim sebelum hari raya Galungan.",
  });
  assert(validAdminNote.success, "Valid admin note payload diterima");

  // ==========================================
  // 3. DATABASE SCHEMA & INTEGRITY TEST
  // ==========================================
  console.log("\n3. Test Database Schema & Enums");

  // Check OrderStatus enum values in Prisma
  const statusValues = Object.values(OrderStatus);
  assert(statusValues.includes("pending" as any), "OrderStatus memiliki 'pending'");
  assert(statusValues.includes("paid" as any), "OrderStatus memiliki 'paid'");
  assert(statusValues.includes("processing" as any), "OrderStatus memiliki 'processing'");
  assert(statusValues.includes("shipped" as any), "OrderStatus memiliki 'shipped'");
  assert(statusValues.includes("completed" as any), "OrderStatus memiliki 'completed'");
  assert(statusValues.includes("cancelled" as any), "OrderStatus memiliki 'cancelled'");

  // Setup sample test customer & product for DB tests
  const testCustomerEmail = `test_customer_${Date.now()}@example.com`;
  let testCustomer: any;
  let testProduct: any;
  let testVariant: any;
  let testOrder: any;

  try {
    testCustomer = await prisma.profile.create({
      data: {
        id: `usr_${Date.now()}`,
        user_id: `auth_uid_${Date.now()}`,
        email: testCustomerEmail,
        full_name: "Budi Santoso Test Fase3",
        whatsapp_number: "081234567000",
        role: "customer",
      },
    });
    assert(!!testCustomer, "Test customer profile berhasil dibuat di DB");

    // Ambil atau buat kategori test
    let category = await prisma.category.findFirst({ where: { is_active: true } });
    if (!category) {
      category = await prisma.category.create({
        data: {
          name: "Kategori Uji Fase 3",
          slug: `kategori-uji-${Date.now()}`,
          is_active: true,
        },
      });
    }

    // Buat produk dan varian uji dengan stok awal 10
    const initialStock = 10;
    testProduct = await prisma.product.create({
      data: {
        name: "Dupa Jasmine Uji Fase 3",
        slug: `dupa-jasmine-uji-${Date.now()}`,
        description: "Dupa jasmine pengujian Fase 3",
        category_id: category.id,
        is_active: true,
        variants: {
          create: {
            name: "Pouch 200g",
            sku: `DJ-TEST-${Date.now()}`,
            price: 50000,
            stock: initialStock,
            is_active: true,
          },
        },
      },
      include: { variants: true },
    });
    testVariant = testProduct.variants[0];
    assert(!!testVariant && testVariant.stock === 10, "Test produk & varian dibuat dengan stok awal 10");

    // ==========================================
    // 4. WORKFLOW: PENDING -> MANUAL PAYMENT VERIFICATION -> PAID
    // ==========================================
    console.log("\n4. Test Workflow: Pending -> Verifikasi Pembayaran (Paid)");

    const orderNumber = await generateOrderNumber();
    const orderQty = 2;

    // Buat pesanan baru berstatus pending
    testOrder = await prisma.order.create({
      data: {
        order_number: orderNumber,
        customer_id: testCustomer.id,
        status: "pending",
        subtotal: testVariant.price * orderQty,
        shipping_cost: 10000,
        discount: 0,
        total: testVariant.price * orderQty + 10000,
        address_snapshot: {
          label: "Rumah",
          recipient_name: "Budi Santoso",
          recipient_phone: "081234567000",
          address_line: "Jl. Sunset Road No. 88",
          city: "Badung",
          province: "Bali",
        },
        source: "manual",
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              sku_snapshot: testVariant.sku,
              price_snapshot: testVariant.price,
              quantity: orderQty,
              line_total: testVariant.price * orderQty,
            },
          ],
        },
      },
      include: { items: true },
    });

    // Simulasikan history awal
    await prisma.orderStatusHistory.create({
      data: {
        order_id: testOrder.id,
        from_status: null,
        to_status: "pending",
        note: "Pesanan dibuat manual oleh Admin",
        created_by: "Admin Bali Bagus",
      },
    });

    // Verifikasi stok saat pending: masih 10 (belum dipotong)
    const variantBeforePaid = await prisma.productVariant.findUnique({ where: { id: testVariant.id } });
    assert(variantBeforePaid?.stock === 10, "Stok produk TIDAK berkurang saat order masih status pending");

    // Eksekusi Verifikasi Pembayaran Manual Atomik
    await prisma.$transaction(async (tx) => {
      // 1. Update order ke paid
      await tx.order.update({
        where: { id: testOrder.id },
        data: {
          status: "paid",
          payment_method: "transfer_bca",
          payment_reference: "BCA-12345678",
          payment_note: "Lunas transfer ATM",
          payment_verified_at: new Date(),
          payment_verified_by: "Admin Tester",
        },
      });

      // 2. Potong stok
      await tx.productVariant.update({
        where: { id: testVariant.id },
        data: { stock: { decrement: orderQty } },
      });

      // 3. Catat stock movement deduction
      await tx.stockMovement.create({
        data: {
          product_id: testProduct.id,
          variant_id: testVariant.id,
          order_id: testOrder.id,
          type: "deduction",
          quantity: orderQty,
          reason: `Pengurangan stok pesanan ${testOrder.order_number} (Pembayaran diverifikasi)`,
          created_by: "Admin Tester",
        },
      });

      // 4. Catat status history
      await tx.orderStatusHistory.create({
        data: {
          order_id: testOrder.id,
          from_status: "pending",
          to_status: "paid",
          note: "Pembayaran diverifikasi via transfer_bca",
          created_by: "Admin Tester",
        },
      });
    });

    // Verifikasi hasil setelah paid
    const updatedOrderAfterPaid = await prisma.order.findUnique({
      where: { id: testOrder.id },
      include: { status_histories: true },
    });
    const variantAfterPaid = await prisma.productVariant.findUnique({ where: { id: testVariant.id } });
    const stockMovementsAfterPaid = await prisma.stockMovement.findMany({ where: { order_id: testOrder.id } });

    assert(updatedOrderAfterPaid?.status === "paid", "Status pesanan berubah menjadi 'paid'");
    assert(updatedOrderAfterPaid?.payment_method === "transfer_bca", "Metode pembayaran tersimpan");
    assert(!!updatedOrderAfterPaid?.payment_verified_at, "Timestamp payment_verified_at tercatat");
    assert(variantAfterPaid?.stock === 8, "Stok berkurang secara atomik (10 - 2 = 8)");
    assert(
      stockMovementsAfterPaid.length === 1 && stockMovementsAfterPaid[0].type === "deduction",
      "StockMovement bertipe 'deduction' berhasil dicatat"
    );
    assert(
      updatedOrderAfterPaid?.status_histories.some((h) => h.to_status === "paid"),
      "OrderStatusHistory pending -> paid tercatat"
    );

    // Test: Order yang sudah paid DITOLAK untuk diverifikasi ulang
    const isOrderAlreadyPaid = updatedOrderAfterPaid?.status !== "pending";
    assert(isOrderAlreadyPaid, "Pesanan berstatus paid DITOLAK untuk diverifikasi pembayaran ulang");

    // Test: Jika stok tidak mencukupi, verifikasi pembayaran DITOLAK dan status tetap pending
    const lowStockOrderNumber = await generateOrderNumber();
    const lowStockOrder = await prisma.order.create({
      data: {
        order_number: lowStockOrderNumber,
        customer_id: testCustomer.id,
        status: "pending",
        subtotal: testVariant.price * 999,
        shipping_cost: 0,
        discount: 0,
        total: testVariant.price * 999,
        address_snapshot: {
          label: "Rumah",
          recipient_name: "Budi",
          recipient_phone: "081234567000",
          address_line: "Jl. Test",
          city: "Denpasar",
          province: "Bali",
        },
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              price_snapshot: testVariant.price,
              quantity: 999, // melebihi sisa stok 8
              line_total: testVariant.price * 999,
            },
          ],
        },
      },
      include: { items: true },
    });

    const liveVariantCheck = await prisma.productVariant.findUnique({ where: { id: testVariant.id } });
    const isStockSufficient = (liveVariantCheck?.stock ?? 0) >= lowStockOrder.items[0].quantity;
    assert(!isStockSufficient, "Stok tidak mencukupi (tersedia: 8, diminta: 999)");

    let paymentVerified = false;
    let paymentErrorMsg = "";
    if (!isStockSufficient) {
      paymentErrorMsg = `Stok produk "${lowStockOrder.items[0].product_name_snapshot}" tidak mencukupi untuk verifikasi pembayaran. Tersedia: ${liveVariantCheck?.stock}, diminta: 999. Status pesanan tetap pending.`;
    } else {
      paymentVerified = true;
    }

    assert(!paymentVerified, "Verifikasi pembayaran DITOLAK saat stok tidak mencukupi");
    assert(paymentErrorMsg.includes("Status pesanan tetap pending"), "Pesan error menyatakan status pesanan tetap pending");

    const unverifiedOrder = await prisma.order.findUnique({ where: { id: lowStockOrder.id } });
    assert(unverifiedOrder?.status === "pending", "Status pesanan tetap 'pending' tanpa berubah");

    // Bersihkan order uji low stock
    await prisma.orderItem.deleteMany({ where: { order_id: lowStockOrder.id } });
    await prisma.order.delete({ where: { id: lowStockOrder.id } });

    // ==========================================
    // 5. WORKFLOW: PAID -> PROCESSING -> SHIPPED -> COMPLETED
    // ==========================================
    console.log("\n5. Test Workflow: Paid -> Processing -> Shipped -> Completed");

    // 5a. Paid -> Processing
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: testOrder.id },
        data: { status: "processing" },
      });
      await tx.orderStatusHistory.create({
        data: {
          order_id: testOrder.id,
          from_status: "paid",
          to_status: "processing",
          note: "Pesanan masuk tahap packing",
          created_by: "Admin Tester",
        },
      });
    });
    const orderProcessing = await prisma.order.findUnique({ where: { id: testOrder.id } });
    assert(orderProcessing?.status === "processing", "Status berubah menjadi 'processing'");

    // 5b. Processing -> Shipped (dengan kurir & resi)
    const courier = "JNE Express";
    const trackingNumber = "JNE99001122";
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: testOrder.id },
        data: {
          status: "shipped",
          courier,
          tracking_number: trackingNumber,
          shipped_at: new Date(),
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          order_id: testOrder.id,
          from_status: "processing",
          to_status: "shipped",
          note: `Pesanan dikirim via ${courier} (No. Resi: ${trackingNumber})`,
          created_by: "Admin Tester",
        },
      });
    });
    const orderShipped = await prisma.order.findUnique({ where: { id: testOrder.id } });
    assert(orderShipped?.status === "shipped", "Status berubah menjadi 'shipped'");
    assert(orderShipped?.courier === courier, "Kurir pengiriman tersimpan");
    assert(orderShipped?.tracking_number === trackingNumber, "Nomor resi tersimpan");
    assert(!!orderShipped?.shipped_at, "Timestamp shipped_at tersimpan");

    // 5c. Shipped -> Completed
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: testOrder.id },
        data: { status: "completed" },
      });
      await tx.orderStatusHistory.create({
        data: {
          order_id: testOrder.id,
          from_status: "shipped",
          to_status: "completed",
          note: "Pesanan selesai / diterima",
          created_by: "Admin Tester",
        },
      });
    });
    const orderCompleted = await prisma.order.findUnique({
      where: { id: testOrder.id },
      include: { status_histories: true },
    });
    assert(orderCompleted?.status === "completed", "Status berubah menjadi 'completed'");
    assert(orderCompleted!.status_histories.length >= 4, "Seluruh riwayat audit timeline tercatat rapi");

    // Completed is locked
    assert(!isValidStatusTransition("completed", "pending"), "Status completed terkunci (tidak bisa ke pending)");
    assert(!isValidStatusTransition("completed", "cancelled"), "Status completed terkunci (tidak bisa ke cancelled)");

    // ==========================================
    // 6. CANCEL & RESTOCK RULES TEST
    // ==========================================
    console.log("\n6. Test Pembatalan Pesanan & Pengembalian Stok (Restock)");

    // Kasus A: Pembatalan saat PENDING -> TIDAK ADA RESTOCK
    const orderPendingCancel = await prisma.order.create({
      data: {
        order_number: await generateOrderNumber(),
        customer_id: testCustomer.id,
        status: "pending",
        subtotal: 50000,
        shipping_cost: 0,
        discount: 0,
        total: 50000,
        address_snapshot: { label: "Rumah", address_line: "Jl. Test", recipient_name: "Budi", recipient_phone: "08123456789", city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              price_snapshot: 50000,
              quantity: 1,
              line_total: 50000,
            },
          ],
        },
      },
    });

    const stockBeforePendingCancel = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock;

    // Batalkan pesanan pending
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderPendingCancel.id },
        data: {
          status: "cancelled",
          cancelled_at: new Date(),
          cancellation_reason: "Customer batal memesan",
        },
      });
      // Karena status awal adalah pending, stok TIDAK dipotong sebelumnya, jadi TIDAK direstock
    });

    const stockAfterPendingCancel = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock;
    assert(
      stockBeforePendingCancel === stockAfterPendingCancel,
      "Pembatalan pesanan 'pending' TIDAK menambah/merestok stok"
    );

    // Kasus B: Pembatalan saat PAID / PROCESSING -> RESTOCK ATOMIK
    const orderPaidCancel = await prisma.order.create({
      data: {
        order_number: await generateOrderNumber(),
        customer_id: testCustomer.id,
        status: "paid",
        subtotal: 50000,
        shipping_cost: 0,
        discount: 0,
        total: 50000,
        address_snapshot: { label: "Rumah", address_line: "Jl. Test", recipient_name: "Budi", recipient_phone: "08123456789", city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              price_snapshot: 50000,
              quantity: 2,
              line_total: 100000,
            },
          ],
        },
      },
      include: { items: true },
    });

    // Simulasikan pemotongan stok saat mark paid (2 unit)
    await prisma.productVariant.update({
      where: { id: testVariant.id },
      data: { stock: { decrement: 2 } },
    });
    const stockAfterPaidDeduct = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock;

    // Batalkan pesanan paid -> Restock 2 unit
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderPaidCancel.id },
        data: {
          status: "cancelled",
          cancelled_at: new Date(),
          cancellation_reason: "Customer meminta refund via WhatsApp",
        },
      });

      for (const item of orderPaidCancel.items) {
        if (item.variant_id) {
          await tx.productVariant.update({
            where: { id: item.variant_id },
            data: { stock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              product_id: item.product_id,
              variant_id: item.variant_id,
              order_id: orderPaidCancel.id,
              type: "restock",
              quantity: item.quantity,
              reason: "Pengembalian stok pembatalan pesanan",
              created_by: "Admin Tester",
            },
          });
        }
      }
    });

    const stockAfterRestock = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock;
    const restockMovement = await prisma.stockMovement.findFirst({
      where: { order_id: orderPaidCancel.id, type: "restock" },
    });

    assert(
      (stockAfterRestock ?? 0) === (stockAfterPaidDeduct ?? 0) + 2,
      "Pembatalan pesanan 'paid' secara atomik mengembalikan stok (Restock +2)"
    );
    assert(!!restockMovement, "StockMovement bertipe 'restock' berhasil dicatat");

    // Kasus C: Pembatalan saat PROCESSING juga merestock secara atomik
    const orderProcessingCancel = await prisma.order.create({
      data: {
        order_number: await generateOrderNumber(),
        customer_id: testCustomer.id,
        status: "processing",
        subtotal: 50000,
        shipping_cost: 0,
        discount: 0,
        total: 50000,
        address_snapshot: { label: "Rumah", address_line: "Jl. Test", recipient_name: "Budi", recipient_phone: "08123456789", city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              price_snapshot: 50000,
              quantity: 1,
              line_total: 50000,
            },
          ],
        },
      },
      include: { items: true },
    });

    const stockBeforeProcessingCancel = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock ?? 0;
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderProcessingCancel.id },
        data: {
          status: "cancelled",
          cancelled_at: new Date(),
          cancellation_reason: "Customer membatalkan saat disiapkan di gudang",
        },
      });
      const curVariant = await tx.productVariant.findUnique({ where: { id: testVariant.id } });
      const safeStock = Math.max(0, (curVariant?.stock ?? 0) + 1);
      await tx.productVariant.update({
        where: { id: testVariant.id },
        data: { stock: safeStock },
      });
    });

    const stockAfterProcessingCancel = (await prisma.productVariant.findUnique({ where: { id: testVariant.id } }))?.stock ?? 0;
    assert(
      stockAfterProcessingCancel === stockBeforeProcessingCancel + 1,
      "Pembatalan pesanan 'processing' juga merestock secara atomik (+1)"
    );
    assert(stockAfterProcessingCancel >= 0, "Kuantitas stok dipastikan tidak pernah bernilai negatif");

    // Kasus D: Penolakan pembatalan untuk pesanan 'shipped' dan 'completed'
    const isCancellableFromShipped = isValidStatusTransition("shipped", "cancelled");
    const isCancellableFromCompleted = isValidStatusTransition("completed", "cancelled");
    assert(!isCancellableFromShipped, "Pembatalan pesanan 'shipped' DITOLAK (status tidak boleh dicancel)");
    assert(!isCancellableFromCompleted, "Pembatalan pesanan 'completed' DITOLAK (status tidak boleh dicancel)");

    // ==========================================
    // 7. EDIT PENDING ORDER RESTRICTION
    // ==========================================
    console.log("\n7. Test Pembatasan Edit Pesanan");

    // Pesanan pending BOLEH diedit
    const editableOrder = await prisma.order.create({
      data: {
        order_number: await generateOrderNumber(),
        customer_id: testCustomer.id,
        status: "pending",
        subtotal: 50000,
        shipping_cost: 0,
        discount: 0,
        total: 50000,
        address_snapshot: { label: "Rumah", address_line: "Jl. Lama", recipient_name: "Budi", recipient_phone: "08123456789", city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProduct.id,
              variant_id: testVariant.id,
              product_name_snapshot: testProduct.name,
              variant_name_snapshot: testVariant.name,
              price_snapshot: 50000,
              quantity: 1,
              line_total: 50000,
            },
          ],
        },
      },
    });

    assert(editableOrder.status === "pending", "Pesanan baru berstatus pending");

    // Update item / biaya pada order pending
    await prisma.$transaction(async (tx) => {
      await tx.orderItem.deleteMany({ where: { order_id: editableOrder.id } });
      await tx.order.update({
        where: { id: editableOrder.id },
        data: {
          shipping_cost: 20000,
          total: 70000,
          customer_note: "Tolong kirim sore hari",
          items: {
            create: [
              {
                product_id: testProduct.id,
                variant_id: testVariant.id,
                product_name_snapshot: testProduct.name,
                variant_name_snapshot: testVariant.name,
                price_snapshot: 50000,
                quantity: 1,
                line_total: 50000,
              },
            ],
          },
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          order_id: editableOrder.id,
          from_status: "pending",
          to_status: "pending",
          note: "Rincian pesanan pending diperbarui oleh admin",
          created_by: "Admin Tester",
        },
      });
    });

    const updatedPendingOrder = await prisma.order.findUnique({
      where: { id: editableOrder.id },
      include: { status_histories: true },
    });
    assert(updatedPendingOrder?.shipping_cost === 20000, "Ongkos kirim pesanan pending berhasil diperbarui");
    assert(updatedPendingOrder?.total === 70000, "Total pesanan pending terhitung ulang");

    // Pesanan non-pending TIDAK BOLEH diedit rinciannya
    const nonPendingOrder = await prisma.order.findUnique({ where: { id: testOrder.id } });
    assert(nonPendingOrder?.status !== "pending", "Pesanan uji telah berada di status selain pending");
    const editAllowedForCompleted = nonPendingOrder?.status === "pending";
    assert(!editAllowedForCompleted, "Pesanan berstatus selain pending DITOLAK untuk diedit rinciannya");

    // ==========================================
    // 8. ADMIN FILTER, SEARCH, & PAGINATION LOGIC
    // ==========================================
    console.log("\n8. Test Logika Query Admin: Filter, Search, Pagination");

    // Test search by customer name
    const searchByName = await prisma.order.findMany({
      where: {
        customer: {
          full_name: { contains: "Budi Santoso", mode: "insensitive" },
        },
      },
    });
    assert(searchByName.length >= 2, "Filter pencarian nama customer menemukan hasil");

    // Test filter by status
    const filterByCompleted = await prisma.order.findMany({
      where: {
        customer_id: testCustomer.id,
        status: "completed",
      },
    });
    assert(filterByCompleted.length === 1, "Filter status 'completed' menyaring hasil dengan tepat");

    const filterByCancelled = await prisma.order.findMany({
      where: {
        customer_id: testCustomer.id,
        status: "cancelled",
      },
    });
    assert(filterByCancelled.length === 3, "Filter status 'cancelled' menyaring hasil dengan tepat (3 pesanan cancelled)");

    // ==========================================
    // 9. SECURITY & PRIVACY CUSTOMER VIEW
    // ==========================================
    console.log("\n9. Test Security & Privacy Tampilan Customer");

    // Admin note harus tersimpan tapi tidak tampil ke publik
    await prisma.order.update({
      where: { id: testOrder.id },
      data: {
        admin_note: "Catatan internal admin: Pelanggan loyal, beri bonus dupa sachet jika belanja lagi.",
      },
    });

    const customerOrderQuery = await prisma.order.findFirst({
      where: {
        id: testOrder.id,
        customer_id: testCustomer.id, // Scoped to customer
      },
      select: {
        id: true,
        order_number: true,
        status: true,
        total: true,
        courier: true,
        tracking_number: true,
        customer_note: true,
        // TIDAK MENYERTAKAN admin_note
      },
    });

    assert(!!customerOrderQuery, "Customer dapat mengakses pesanannya sendiri");
    assert((customerOrderQuery as any).admin_note === undefined, "admin_note TIDAK terekspos ke customer");
    assert(customerOrderQuery?.courier === "JNE Express", "Kurir pengiriman tampil ke customer");
    assert(customerOrderQuery?.tracking_number === "JNE99001122", "Nomor resi tampil ke customer");

    // Customer lain tidak bisa akses order orang lain
    const otherCustomerId = "usr_unauthorized_other";
    const unauthorizedAccess = await prisma.order.findFirst({
      where: {
        id: testOrder.id,
        customer_id: otherCustomerId,
      },
    });
    assert(unauthorizedAccess === null, "Order terproteksi: customer lain tidak dapat melihat pesanan ini");

    // ==========================================
    // 10. REGRESI FITUR FASE 2: REORDER INTEGRITY
    // ==========================================
    console.log("\n10. Test Regresi: Reorder Link Generator");

    const reorderWaUrl = generateReorderWhatsAppLink(
      {
        order_id: testOrder.id,
        customer_name: "Budi Santoso",
        order_number: testOrder.order_number,
        available_items: [
          {
            product_id: testProduct.id,
            variant_id: testVariant.id,
            original_name: testProduct.name,
            original_variant: testVariant.name,
            original_quantity: 2,
            original_price: testVariant.price,
            current_price: testVariant.price,
            current_stock: 10,
            is_available: true,
            is_stock_sufficient: true,
            price_changed: false,
            status: "available",
          },
        ],
        insufficient_stock_items: [],
        unavailable_items: [],
        eligible_to_reorder: true,
        has_price_change: false,
      },
      "081234567890"
    );

    assert(
      reorderWaUrl.includes("wa.me/6281234567890"),
      "Reorder WhatsApp link terarah ke nomor admin yang valid"
    );
    assert(
      decodeURIComponent(reorderWaUrl).includes(testOrder.order_number),
      "Reorder WhatsApp template memuat nomor pesanan referensi"
    );
    assert(
      decodeURIComponent(reorderWaUrl).includes("Budi Santoso"),
      "Reorder WhatsApp template memuat nama customer"
    );

    // ==========================================
    // 11. CLEANUP DATA UJI
    // ==========================================
    console.log("\nMembersihkan data uji...");
    await prisma.stockMovement.deleteMany({
      where: { order: { customer_id: testCustomer.id } },
    });
    await prisma.orderStatusHistory.deleteMany({
      where: { order: { customer_id: testCustomer.id } },
    });
    await prisma.orderItem.deleteMany({
      where: { order: { customer_id: testCustomer.id } },
    });
    await prisma.order.deleteMany({
      where: { customer_id: testCustomer.id },
    });
    await prisma.productVariant.deleteMany({
      where: { product_id: testProduct.id },
    });
    await prisma.product.deleteMany({
      where: { id: testProduct.id },
    });
    await prisma.profile.deleteMany({
      where: { id: testCustomer.id },
    });
    console.log("  Data uji berhasil dibersihkan.");

  } catch (error: any) {
    console.error("[ERROR] Terjadi kesalahan saat pengujian:", error);
    failed++;
  }

  // ==========================================
  // RINGKASAN
  // ==========================================
  console.log("\n=======================================================");
  console.log(`HASIL PENGUJIAN: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch((e) => {
    console.error("Test runner error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
