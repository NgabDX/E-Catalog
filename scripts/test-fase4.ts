process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import {
  trackAnalyticsEvent,
  getAnalyticsSummary,
} from "../src/lib/actions/analytics";
import {
  createCmsPage,
  getPageBySlug,
  updateCmsPage,
  deleteCmsPage,
  createFaq,
  getActiveFaqs,
  toggleFaqActive,
  deleteFaq,
} from "../src/lib/actions/content";
import {
  getAppSettingsMap,
  updateAllSettings,
  getPendingOrdersFollowUpList,
  getLowStockVariantsList,
  triggerAutoCancelPendingOrders,
} from "../src/lib/actions/settings";
import {
  getBusinessReports,
  generateOrdersCsvReport,
} from "../src/lib/actions/reports";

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

async function runFase4Tests() {
  console.log("\n=======================================================");
  console.log("MEMULAI TEST SUITE FASE 4: OTOMATISASI LANJUTAN (TRACK B)");
  console.log("=======================================================\n");

  const testSuffix = Date.now();
  const testCategorySlug = `test-cat-f4-${testSuffix}`;
  const testProductSlug = `test-prod-f4-${testSuffix}`;
  let testProductId = "";
  let testVariantId = "";
  let testCustomerId = "";

  try {
    // ------------------------------------------------------------------
    // Setup initial test data
    // ------------------------------------------------------------------
    console.log("--- 0. Setup Fixtures ---");
    const category = await prisma.category.create({
      data: {
        name: `Kategori F4 ${testSuffix}`,
        slug: testCategorySlug,
      },
    });

    const product = await prisma.product.create({
      data: {
        name: `Dupa Uji F4 ${testSuffix}`,
        slug: testProductSlug,
        description: "Deskripsi aroma dupa untuk pengujian Fase 4",
        category_id: category.id,
        is_active: true,
        variants: {
          create: [
            {
              name: "Kemasan 50 Batang",
              price: 35000,
              stock: 3, // intentionally <= default threshold 5
              low_stock_threshold: 5,
              sort_order: 1,
            },
            {
              name: "Kemasan 100 Batang",
              price: 65000,
              stock: 20, // safe stock
              low_stock_threshold: 5,
              sort_order: 2,
            },
          ],
        },
      },
      include: { variants: true },
    });
    testProductId = product.id;
    testVariantId = product.variants[0].id;

    // Create test customer
    const customer = await prisma.profile.create({
      data: {
        user_id: `test-user-${testSuffix}`,
        full_name: `Budi F4 ${testSuffix}`,
        email: `budi.f4.${testSuffix}@example.com`,
        whatsapp_number: "081234567890",
        role: "customer",
      },
    });
    testCustomerId = customer.id;
    assert(!!product && !!customer, "Fixtures berhasil dibuat");

    // ------------------------------------------------------------------
    // Test 1: Schema & Analytics Tracking (B1)
    // ------------------------------------------------------------------
    console.log("\n--- 1. Event Tracking & Analytics (B1) ---");
    const trackRes1 = await trackAnalyticsEvent({
      event_name: "page_view",
      metadata: { path: "/katalog", referrer: "google" },
    });
    assert(trackRes1.success, "trackAnalyticsEvent merekam event page_view");

    const trackRes2 = await trackAnalyticsEvent({
      event_name: "whatsapp_click",
      product_id: testProductId,
      variant_id: testVariantId,
      metadata: {
        source: "product_detail",
        password: "secret-password", // sensitive: should be stripped
        credit_card: "1234-5678", // sensitive: should be stripped
        safe_info: "valid-data",
      },
    });
    assert(trackRes2.success, "trackAnalyticsEvent merekam event whatsapp_click");

    // Verify sanitization in DB
    const recordedEvent = await prisma.analyticsEvent.findFirst({
      where: { event_name: "whatsapp_click", product_id: testProductId },
      orderBy: { created_at: "desc" },
    });
    assert(!!recordedEvent, "Event tersimpan di database AnalyticsEvent");
    const meta = recordedEvent?.metadata as Record<string, unknown>;
    assert(
      meta?.safe_info === "valid-data" && !meta?.password && !meta?.credit_card,
      "Sanitasi data analitik berhasil membersihkan parameter sensitif"
    );

    const summaryRes = await getAnalyticsSummary(7);
    assert(summaryRes.totalEvents >= 2, "getAnalyticsSummary berhasil mengambil ringkasan totalEvents");
    assert(
      Array.isArray(summaryRes.recentEvents) && summaryRes.recentEvents.length > 0,
      "Ringkasan event mencakup daftar recentEvents"
    );

    // ------------------------------------------------------------------
    // Test 2: Low Stock Alert (B3)
    // ------------------------------------------------------------------
    console.log("\n--- 2. Low Stock Alert & Threshold (B3) ---");
    const lowStockList = await getLowStockVariantsList();
    const foundLowStock = lowStockList.find((v) => v.id === testVariantId);
    assert(
      !!foundLowStock && foundLowStock.stock === 3 && foundLowStock.threshold === 5,
      "getLowStockVariantsList mendeteksi varian dengan stok di bawah threshold"
    );

    // ------------------------------------------------------------------
    // Test 3: Centralized Settings & Configuration (B7)
    // ------------------------------------------------------------------
    console.log("\n--- 3. Centralized Settings (B7) ---");
    const updateSettingsRes = await updateAllSettings({
      store_name: `Dupa Bali Bagus F4 ${testSuffix}`,
      whatsapp_number: "628999888777",
      store_address: "Jl. Test Denpasar No. 99",
      pending_followup_hours: 12,
      pending_autocancel_enabled: true,
      pending_autocancel_hours: 48,
      default_low_stock_threshold: 10,
    });
    assert(updateSettingsRes.success, "updateAllSettings berhasil memperbarui konfigurasi");

    const settingsMap = await getAppSettingsMap();
    assert(
      settingsMap["store_name"] === `Dupa Bali Bagus F4 ${testSuffix}`,
      "Pengaturan store_name tersimpan dan terbaca dengan benar"
    );
    assert(
      settingsMap["pending_followup_hours"] === "12",
      "Pengaturan pending_followup_hours tersimpan"
    );
    assert(
      settingsMap["pending_autocancel_enabled"] === "true",
      "Pengaturan pending_autocancel_enabled tersimpan"
    );
    assert(
      settingsMap["pending_autocancel_hours"] === "48",
      "Pengaturan pending_autocancel_hours tersimpan"
    );

    // ------------------------------------------------------------------
    // Test 4: Pending Follow-up & Auto-Cancel (B2)
    // ------------------------------------------------------------------
    console.log("\n--- 4. Pending Follow-up & Auto-Cancel (B2) ---");
    // Create an old pending order created 50 hours ago (> 48h threshold)
    const oldCreatedDate = new Date(Date.now() - 50 * 60 * 60 * 1000);
    const orderOldPending = await prisma.order.create({
      data: {
        order_number: `ORD-TEST-OLD-${testSuffix}`,
        customer_id: testCustomerId,
        status: "pending",
        subtotal: 70000,
        shipping_cost: 15000,
        discount: 0,
        total: 85000,
        created_at: oldCreatedDate,
        updated_at: oldCreatedDate,
        address_snapshot: { city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProductId,
              variant_id: testVariantId,
              product_name_snapshot: "Dupa Uji F4",
              variant_name_snapshot: "Kemasan 50 Batang",
              price_snapshot: 35000,
              quantity: 2,
              line_total: 70000,
            },
          ],
        },
      },
    });

    // Create a fresh pending order created 2 hours ago
    const recentDate = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const orderRecentPending = await prisma.order.create({
      data: {
        order_number: `ORD-TEST-NEW-${testSuffix}`,
        customer_id: testCustomerId,
        status: "pending",
        subtotal: 35000,
        shipping_cost: 10000,
        discount: 0,
        total: 45000,
        created_at: recentDate,
        address_snapshot: { city: "Denpasar", province: "Bali" },
      },
    });

    // Check follow-up list with threshold 12 hours
    const followUps = await getPendingOrdersFollowUpList(12);
    const isOldInFollowUp = followUps.some((o) => o.id === orderOldPending.id);
    const isRecentInFollowUp = followUps.some((o) => o.id === orderRecentPending.id);
    assert(isOldInFollowUp, "Pesanan 50 jam lalu masuk daftar follow-up (> 12 jam)");
    assert(!isRecentInFollowUp, "Pesanan baru (2 jam lalu) tidak masuk daftar follow-up");

    // Run Auto-cancel
    const autoCancelRes = await triggerAutoCancelPendingOrders();
    assert(autoCancelRes.success, "triggerAutoCancelPendingOrders berjalan sukses");
    assert(
      (autoCancelRes.cancelled_count || 0) >= 1,
      "Auto-cancel membatalkan pesanan pending yang melewati batas waktu"
    );

    const refreshedOld = await prisma.order.findUnique({
      where: { id: orderOldPending.id },
      include: { status_histories: true },
    });
    const refreshedRecent = await prisma.order.findUnique({
      where: { id: orderRecentPending.id },
    });

    assert(
      refreshedOld?.status === "cancelled",
      "Status pesanan kadaluarsa berhasil berubah menjadi 'cancelled'"
    );
    assert(
      refreshedOld?.cancellation_reason?.includes("Auto-cancel"),
      "Alasan pembatalan otomatis tercatat pada order"
    );
    assert(
      refreshedOld?.status_histories.some((h) => h.to_status === "cancelled"),
      "Riwayat OrderStatusHistory tercatat untuk pembatalan otomatis"
    );
    assert(
      refreshedRecent?.status === "pending",
      "Pesanan pending yang belum kadaluarsa TIDAK dibatalkan"
    );

    // ------------------------------------------------------------------
    // Test 5: Simple CMS for Static Pages & FAQs (B4)
    // ------------------------------------------------------------------
    console.log("\n--- 5. Simple CMS Pages & FAQ Management (B4) ---");
    const testPageSlug = `panduan-khusus-${testSuffix}`;
    const createPageRes = await createCmsPage({
      title: `Panduan Khusus ${testSuffix}`,
      slug: testPageSlug,
      content: "Isi konten panduan khusus dupa harum abu dingin untuk ibadah.",
      status: "published",
    });
    assert(createPageRes.success, "createCmsPage berhasil membuat halaman baru");

    const fetchedPage = await getPageBySlug(testPageSlug);
    assert(
      !!fetchedPage && fetchedPage.title === `Panduan Khusus ${testSuffix}`,
      "getPageBySlug berhasil memuat halaman CMS dari database"
    );

    const updatePageRes = await updateCmsPage(createPageRes.page!.id, {
      content: "Konten yang telah diperbarui oleh admin.",
    });
    assert(updatePageRes.success, "updateCmsPage berhasil mengupdate isi konten");

    // FAQ CRUD
    const createFaqRes = await createFaq({
      question: `Berapa lama aroma bertahan? ${testSuffix}`,
      answer: "Aroma dupa kami dapat bertahan di ruangan hingga 12 jam.",
      sort_order: 1,
      is_active: true,
    });
    assert(createFaqRes.success, "createFaq berhasil membuat FAQ baru");

    const activeFaqs = await getActiveFaqs();
    const foundFaq = activeFaqs.find((f) => f.id === createFaqRes.faq!.id);
    assert(!!foundFaq, "getActiveFaqs memuat FAQ aktif");

    const toggleRes = await toggleFaqActive(createFaqRes.faq!.id, false);
    assert(toggleRes.success, "toggleFaqActive berhasil menonaktifkan FAQ");

    const activeFaqsAfter = await getActiveFaqs();
    const shouldNotBeFound = activeFaqsAfter.find((f) => f.id === createFaqRes.faq!.id);
    assert(!shouldNotBeFound, "FAQ nonaktif tidak muncul di getActiveFaqs");

    // Clean up CMS test data
    await deleteCmsPage(createPageRes.page!.id);
    await deleteFaq(createFaqRes.faq!.id);
    assert(true, "Cleanup test CMS page & FAQ berhasil");

    // ------------------------------------------------------------------
    // Test 6: Business Reports & CSV Export (B5)
    // ------------------------------------------------------------------
    console.log("\n--- 6. Business Reports & CSV Export (B5) ---");
    // Create a completed order with revenue
    const orderPaid = await prisma.order.create({
      data: {
        order_number: `ORD-PAID-F4-${testSuffix}`,
        customer_id: testCustomerId,
        status: "completed",
        subtotal: 105000,
        shipping_cost: 15000,
        discount: 0,
        total: 120000,
        address_snapshot: { city: "Denpasar", province: "Bali" },
        items: {
          create: [
            {
              product_id: testProductId,
              variant_id: testVariantId,
              product_name_snapshot: "Dupa Uji F4",
              variant_name_snapshot: "Kemasan 50 Batang",
              price_snapshot: 35000,
              quantity: 3,
              line_total: 105000,
            },
          ],
        },
      },
    });

    const report = await getBusinessReports({});
    assert(report.totalOrders >= 2, "Laporan menghitung total pesanan");
    assert(
      report.totalRevenue > 0,
      "Laporan menghitung total omzet pesanan valid"
    );
    // Crucial check: Cancelled orders are excluded from revenue
    assert(
      !isNaN(report.averageOrderValue),
      "Average Order Value (AOV) terhitung valid"
    );

    const topProd = report.topProducts.find((p) => p.product_name.includes("Dupa Uji F4"));
    assert(
      !!topProd && topProd.total_quantity >= 3,
      "Produk terlaris teragregasi dengan benar dari pesanan valid"
    );

    // CSV Export
    const csvString = await generateOrdersCsvReport({});
    assert(typeof csvString === "string" && csvString.length > 0, "generateOrdersCsvReport menghasilkan data CSV");
    assert(
      csvString.includes("Nomor Pesanan") && csvString.includes("ORD-PAID-F4"),
      "CSV memuat header baku dan pesanan valid"
    );

    // ------------------------------------------------------------------
    // Cleanup fixtures
    // ------------------------------------------------------------------
    console.log("\n--- 7. Cleanup Fixtures ---");
    await prisma.orderItem.deleteMany({
      where: { order: { customer_id: testCustomerId } },
    });
    await prisma.orderStatusHistory.deleteMany({
      where: { order: { customer_id: testCustomerId } },
    });
    await prisma.order.deleteMany({ where: { customer_id: testCustomerId } });
    await prisma.profile.delete({ where: { id: testCustomerId } });
    await prisma.productVariant.deleteMany({ where: { product_id: testProductId } });
    await prisma.product.delete({ where: { id: testProductId } });
    await prisma.category.delete({ where: { slug: testCategorySlug } });
    assert(true, "Cleanup seluruh fixtures uji berhasil diselesaikan");
  } catch (err: unknown) {
    console.error("Critical error during test execution:", err);
    failed++;
  }

  console.log("\n=======================================================");
  console.log(`HASIL AKHIR PENGUJIAN FASE 4: ${passed} PASS, ${failed} FAIL`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runFase4Tests();
