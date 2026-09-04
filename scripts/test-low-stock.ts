import { prisma } from "../src/lib/prisma/client";
import { getLowStockVariantsList } from "../src/lib/actions/settings";
import { getAdminProducts, createProduct, updateProduct } from "../src/lib/actions/product";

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
  console.log("TEST SUITE: LOW STOCK ALERT (TRACK B FASE 4)");
  console.log("=======================================================\n");

  // 0. Setup Category
  const category = await prisma.category.findFirst();
  if (!category) {
    throw new Error("No category found in database");
  }

  const now = Date.now();
  const slugA = `test-dupa-lowstock-${now}`;
  const slugB = `test-dupa-healthy-${now}`;

  // 1. Create Product A with:
  // - Variant 1: stock 3, threshold 5 (SHOULD trigger alert)
  // - Variant 2: stock 0, threshold 0 (SHOULD NOT trigger alert because threshold is 0)
  // - Variant 3: stock 20, threshold 10 (SHOULD NOT trigger alert because stock > threshold)
  console.log("--- 1. Create Product with Mixed Low Stock Variants ---");
  const createResA = await createProduct({
    name: `Dupa Uji Low Stock ${now}`,
    slug: slugA,
    category_id: category.id,
    description: "Deskripsi uji dupa dengan varian stok menipis dan threshold custom.",
    is_active: true,
    is_featured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108",
        sort_order: 0,
        is_primary: true,
      },
    ],
    variants: [
      {
        name: "Varian Menipis",
        sku: `LS-${now}-1`,
        price: 35000,
        stock: 3,
        low_stock_threshold: 5, // Alert expected
        is_active: true,
        sort_order: 0,
      },
      {
        name: "Varian Threshold Nol",
        sku: `LS-${now}-2`,
        price: 50000,
        stock: 0,
        low_stock_threshold: 0, // NO alert expected per requirement: jika threshold 0, anggap tidak ada alert
        is_active: true,
        sort_order: 1,
      },
      {
        name: "Varian Cukup",
        sku: `LS-${now}-3`,
        price: 75000,
        stock: 20,
        low_stock_threshold: 10, // NO alert expected (20 > 10)
        is_active: true,
        sort_order: 2,
      },
    ],
  });

  assert(createResA.success, "Product A berhasil dibuat");
  const productAId = createResA.productId!;

  // 2. Create Product B with all healthy stock (or threshold 0)
  console.log("\n--- 2. Create Product B with All Healthy Stock ---");
  const createResB = await createProduct({
    name: `Dupa Uji Stok Aman ${now}`,
    slug: slugB,
    category_id: category.id,
    description: "Deskripsi uji dupa dengan stok aman di atas ambang batas.",
    is_active: true,
    is_featured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108",
        sort_order: 0,
        is_primary: true,
      },
    ],
    variants: [
      {
        name: "Varian Aman 1",
        sku: `OK-${now}-1`,
        price: 40000,
        stock: 50,
        low_stock_threshold: 5,
        is_active: true,
        sort_order: 0,
      },
      {
        name: "Varian Aman 2 (Threshold 0)",
        sku: `OK-${now}-2`,
        price: 60000,
        stock: 10,
        low_stock_threshold: 0,
        is_active: true,
        sort_order: 1,
      },
    ],
  });

  assert(createResB.success, "Product B berhasil dibuat");
  const productBId = createResB.productId!;

  // 3. Test getLowStockVariantsList
  console.log("\n--- 3. Test getLowStockVariantsList ---");
  const lowStockList = await getLowStockVariantsList();
  console.log("Found low stock variants count:", lowStockList.length);

  const foundVarianMenipis = lowStockList.some(
    (v) => v.product_id === productAId && v.variant_name === "Varian Menipis"
  );
  assert(foundVarianMenipis, "Varian Menipis (stok 3 <= threshold 5) MASUK dalam getLowStockVariantsList");

  const foundThresholdNol = lowStockList.some(
    (v) => v.product_id === productAId && v.variant_name === "Varian Threshold Nol"
  );
  assert(!foundThresholdNol, "Varian dengan threshold 0 TIDAK MASUK alert meskipun stok 0");

  const foundVarianCukup = lowStockList.some(
    (v) => v.product_id === productAId && v.variant_name === "Varian Cukup"
  );
  assert(!foundVarianCukup, "Varian Cukup (stok 20 > threshold 10) TIDAK MASUK alert");

  const foundProductB = lowStockList.some((v) => v.product_id === productBId);
  assert(!foundProductB, "Seluruh varian dari Product B TIDAK MASUK alert");

  // 4. Test getAdminProducts with lowStockOnly Filter
  console.log("\n--- 4. Test getAdminProducts with lowStockOnly Filter ---");
  const lowStockProductsRes = await getAdminProducts({ lowStockOnly: true });
  const hasProductA = lowStockProductsRes.products.some((p) => p.id === productAId);
  const hasProductB = lowStockProductsRes.products.some((p) => p.id === productBId);

  assert(hasProductA, "getAdminProducts({ lowStockOnly: true }) MENAMPILKAN Product A");
  assert(!hasProductB, "getAdminProducts({ lowStockOnly: true }) TIDAK MENAMPILKAN Product B");

  // 5. Test Product Remains Active (No Automatic Deactivation)
  console.log("\n--- 5. Verify Products are NOT Automatically Deactivated ---");
  const freshProductA = await prisma.product.findUnique({
    where: { id: productAId },
  });
  assert(freshProductA?.is_active === true, "Product A tetap berstatus aktif (tidak otomatis nonaktif)");

  // 6. Test Admin Editing Threshold per Variant
  console.log("\n--- 6. Test Admin Updating low_stock_threshold ---");
  const updateRes = await updateProduct(productAId, {
    name: freshProductA!.name,
    slug: freshProductA!.slug,
    category_id: freshProductA!.category_id,
    description: freshProductA!.description,
    is_active: true,
    is_featured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108",
        sort_order: 0,
        is_primary: true,
      },
    ],
    variants: [
      {
        name: "Varian Menipis",
        sku: `LS-${now}-1`,
        price: 35000,
        stock: 3,
        low_stock_threshold: 2, // Changed threshold from 5 to 2 (now stock 3 > threshold 2 -> alert clears!)
        is_active: true,
        sort_order: 0,
      },
    ],
  });

  assert(updateRes.success, "updateProduct dengan threshold baru berhasil");

  // Re-check getLowStockVariantsList: alert should now be cleared because 3 > 2
  const updatedLowStockList = await getLowStockVariantsList();
  const stillInLowStock = updatedLowStockList.some(
    (v) => v.product_id === productAId && v.variant_name === "Varian Menipis"
  );
  assert(!stillInLowStock, "Alert hilang setelah admin mengubah threshold menjadi 2 (stok 3 > threshold 2)");

  // 7. Cleanup Fixtures
  console.log("\n--- 7. Cleanup Test Data ---");
  await prisma.productVariant.deleteMany({
    where: { product_id: { in: [productAId, productBId] } },
  });
  await prisma.productImage.deleteMany({
    where: { product_id: { in: [productAId, productBId] } },
  });
  await prisma.product.deleteMany({
    where: { id: { in: [productAId, productBId] } },
  });
  console.log("  ✓ Data fixtures berhasil dibersihkan.");

  console.log("\n=======================================================");
  console.log("ALL LOW STOCK ALERT TESTS PASSED SUCCESSFULLY!");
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
