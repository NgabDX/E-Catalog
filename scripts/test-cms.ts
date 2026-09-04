process.env.TEST_ADMIN_BYPASS = "true";

import { prisma } from "../src/lib/prisma/client";
import {
  createCmsPage,
  getPageBySlug,
  getPageById,
  getAllPagesAdmin,
  updateCmsPage,
  deleteCmsPage,
  createFaq,
  getActiveFaqs,
  getAllFaqsAdmin,
  toggleFaqActive,
  updateFaq,
  deleteFaq,
} from "../src/lib/actions/content";

function assert(condition: any, msg: string) {
  if (!Boolean(condition)) {
    console.error(`[FAIL] ASSERTION FAILED: ${msg}`);
    throw new Error(msg);
  }
  console.log(`  ✓ [PASS] ${msg}`);
}

async function main() {
  console.log("\n=======================================================");
  console.log("TEST SUITE: SIMPLE CMS PAGES & FAQS (TRACK B FASE 4)");
  console.log("=======================================================\n");

  const now = Date.now();
  const testSlug = `uji-cms-${now}`;
  let createdPageId = "";
  let createdFaqId = "";

  try {
    // -------------------------------------------------------------
    // 1. Test Page Model & Actions
    // -------------------------------------------------------------
    console.log("--- 1. Test Page Creation & Retrieval ---");
    const createRes = await createCmsPage({
      slug: testSlug,
      title: "Panduan Khusus Uji CMS",
      content: "Isi konten panduan khusus untuk pengujian sistem CMS Track B.",
      status: "published",
    });

    assert(createRes.success, "createCmsPage berhasil membuat halaman baru");
    assert(Boolean(createRes.page?.id), "Halaman baru memiliki ID unik");
    createdPageId = createRes.page!.id;

    // Get by Slug (published)
    const publicPage = await getPageBySlug(testSlug);
    assert(publicPage !== null, "getPageBySlug berhasil memuat halaman yang published");
    assert(publicPage?.title === "Panduan Khusus Uji CMS", "Judul halaman publik cocok");
    assert(publicPage?.status === "published", "Status halaman adalah published");

    // Get by ID (admin)
    const adminPage = await getPageById(createdPageId);
    assert(adminPage !== null, "getPageById berhasil memuat data halaman untuk admin");
    assert(adminPage?.slug === testSlug, "Slug halaman admin cocok");

    // Get all pages admin
    const allPages = await getAllPagesAdmin();
    assert(allPages.some((p) => p.id === createdPageId), "Halaman baru muncul di getAllPagesAdmin");

    // -------------------------------------------------------------
    // 2. Test Draft/Nonaktif Behavior on Public View
    // -------------------------------------------------------------
    console.log("\n--- 2. Test Draft / Nonaktif Page Isolation ---");
    const updateDraftRes = await updateCmsPage(createdPageId, {
      status: "draft",
    });
    assert(updateDraftRes.success, "updateCmsPage berhasil mengubah status menjadi draft");

    const draftPublicCheck = await getPageBySlug(testSlug);
    assert(
      draftPublicCheck === null,
      "Halaman berstatus 'draft' TIDAK tampil ke publik (getPageBySlug returns null)"
    );

    // Revert to published and test content update
    const updateContentRes = await updateCmsPage(createdPageId, {
      title: "Panduan Uji CMS Terupdate",
      content: "Konten yang telah diperbarui oleh admin tanpa deploy ulang.",
      status: "published",
    });
    assert(updateContentRes.success, "updateCmsPage berhasil memperbarui judul dan konten");

    const updatedPublicCheck = await getPageBySlug(testSlug);
    assert(
      updatedPublicCheck?.title === "Panduan Uji CMS Terupdate",
      "Judul halaman publik berhasil terupdate"
    );
    assert(
      updatedPublicCheck?.content.includes("tanpa deploy ulang"),
      "Isi konten terupdate berhasil dimuat publik"
    );

    // -------------------------------------------------------------
    // 3. Test FAQ Model & Actions
    // -------------------------------------------------------------
    console.log("\n--- 3. Test FAQ Creation, Listing & Toggling ---");
    const createFaqRes = await createFaq({
      question: `Apakah dupa ini tahan angin? (${now})`,
      answer: "Dupa kami memiliki daya bakar stabil dan tidak mudah padam oleh hembusan angin sepoi.",
      sort_order: 999,
      is_active: true,
    });

    assert(createFaqRes.success, "createFaq berhasil membuat FAQ baru");
    assert(Boolean(createFaqRes.faq?.id), "FAQ baru memiliki ID unik");
    createdFaqId = createFaqRes.faq!.id;

    // Check active FAQs on public view
    const activeFaqsBefore = await getActiveFaqs();
    assert(
      activeFaqsBefore.some((f) => f.id === createdFaqId),
      "FAQ aktif MASUK dalam daftar getActiveFaqs() untuk publik"
    );

    // Toggle FAQ to inactive
    console.log("\n--- 4. Test Inactive FAQ Isolation ---");
    const toggleRes = await toggleFaqActive(createdFaqId, false);
    assert(toggleRes.success, "toggleFaqActive berhasil menonaktifkan FAQ");

    const activeFaqsAfter = await getActiveFaqs();
    assert(
      !activeFaqsAfter.some((f) => f.id === createdFaqId),
      "FAQ nonaktif TIDAK MUNCUL dalam getActiveFaqs() publik"
    );

    // Admin should still see all FAQs including inactive ones
    const adminFaqs = await getAllFaqsAdmin();
    const foundAdminFaq = adminFaqs.find((f) => f.id === createdFaqId);
    assert(foundAdminFaq !== undefined, "FAQ nonaktif TETAP BISA dilihat di getAllFaqsAdmin");
    assert(foundAdminFaq?.is_active === false, "Status is_active FAQ admin terbaca false");

    // Update FAQ text
    const updateFaqRes = await updateFaq(createdFaqId, {
      question: `Apakah dupa ini tahan angin? (Updated ${now})`,
      answer: "Jawaban FAQ yang telah disempurnakan.",
      is_active: true,
    });
    assert(updateFaqRes.success, "updateFaq berhasil mengubah konten dan mengaktifkan kembali");

    const activeFaqsReactivated = await getActiveFaqs();
    assert(
      activeFaqsReactivated.some((f) => f.id === createdFaqId),
      "FAQ yang diaktifkan kembali MUNCUL di getActiveFaqs()"
    );

    // -------------------------------------------------------------
    // 5. Test Fallback Mechanism for Missing Pages
    // -------------------------------------------------------------
    console.log("\n--- 5. Test Fallback for Non-Existent Slugs ---");
    const missingPage = await getPageBySlug("halaman-yang-pasti-tidak-ada-xyz");
    assert(missingPage === null, "Slug yang belum ada di database mengembalikan null (siap fallback statis)");

    // -------------------------------------------------------------
    // 6. Cleanup Test Data
    // -------------------------------------------------------------
    console.log("\n--- 6. Cleanup Test Fixtures ---");
    if (createdPageId) {
      await deleteCmsPage(createdPageId);
      console.log("  ✓ Test Page fixture dibersihkan.");
    }
    if (createdFaqId) {
      await deleteFaq(createdFaqId);
      console.log("  ✓ Test FAQ fixture dibersihkan.");
    }

    console.log("\n=======================================================");
    console.log("ALL CMS PAGES & FAQS TESTS PASSED SUCCESSFULLY!");
    console.log("=======================================================\n");
  } catch (err: any) {
    // Cleanup on failure
    if (createdPageId) {
      await prisma.page.deleteMany({ where: { id: createdPageId } });
    }
    if (createdFaqId) {
      await prisma.fAQ.deleteMany({ where: { id: createdFaqId } });
    }
    throw err;
  }
}

main()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
