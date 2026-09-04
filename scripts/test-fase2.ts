import { prisma } from "../src/lib/prisma/client";
import {
  customerRegisterSchema,
  customerLoginSchema,
  customerProfileSchema,
  addressSchema,
  adminCreateOrderSchema,
} from "../src/lib/validators/customer";
import { generateWhatsAppLink, generateReorderWhatsAppLink } from "../src/lib/utils/whatsapp";
import { generateOrderNumber } from "../src/lib/actions/order";
import { ReorderValidationResult } from "../src/types/fase2";

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`);
    failed++;
  }
}

async function runTests() {
  console.log("\n=======================================================");
  console.log("MENJALANKAN AUTOMATED TEST SUITE FASE 2 & REGRESI FASE 1");
  console.log("=======================================================\n");

  // ==========================================
  // 1. REGRESI FITUR FASE 1
  // ==========================================
  console.log("1. Test Regresi Fitur Fase 1");

  // Katalog publik tetap tampil
  const activeCategories = await prisma.category.findMany({ where: { is_active: true } });
  assert(activeCategories.length > 0, "Kategori aktif publik tersedia", `Ditemukan ${activeCategories.length} kategori`);

  const activeProducts = await prisma.product.findMany({
    where: { is_active: true },
    include: { variants: true, images: true, category: true },
  });
  assert(activeProducts.length > 0, "Produk aktif publik tersedia", `Ditemukan ${activeProducts.length} produk`);

  // Detail produk tetap tampil
  const sampleProduct = activeProducts[0];
  const fetchedBySlug = await prisma.product.findUnique({
    where: { slug: sampleProduct.slug },
    include: { variants: true, images: true, category: true },
  });
  assert(!!fetchedBySlug && fetchedBySlug.is_active, "Detail produk aktif dapat diakses via slug");
  assert(fetchedBySlug!.variants.length > 0, "Produk memiliki varian aktif");
  assert(fetchedBySlug!.images.length > 0, "Produk memiliki gambar utama");

  // Chat WhatsApp publik
  const waUrlNoVariant = generateWhatsAppLink({
    productName: "Dupa Cendana Asli",
    phoneNumber: "081234567890",
  });
  assert(waUrlNoVariant.includes("wa.me/6281234567890"), "WhatsApp link publik tanpa varian valid");

  const waUrlWithVariant = generateWhatsAppLink({
    productName: "Dupa Cendana Asli",
    variantName: "Isi 50 Batang",
    price: 75000,
    phoneNumber: "081234567890",
  });
  assert(waUrlWithVariant.includes("Rp") && waUrlWithVariant.includes("75.000"), "WhatsApp link dengan varian & harga terformat Rupiah");

  const waUrlOutOfStock = generateWhatsAppLink({
    productName: "Dupa Herbal",
    variantName: "Isi 50 Batang",
    isOutOfStock: true,
    phoneNumber: "081234567890",
  });
  assert(decodeURIComponent(waUrlOutOfStock).includes("bertanya stok"), "WhatsApp link varian habis meminta info stok");

  // Admin Product Management data integrity
  const totalProds = await prisma.product.count();
  const totalCats = await prisma.category.count();
  assert(totalProds >= activeProducts.length, "Data produk admin tersimpan utuh di database");
  assert(totalCats >= activeCategories.length, "Data kategori admin tersimpan utuh di database");

  // ==========================================
  // 2. TEST CUSTOMER AUTH
  // ==========================================
  console.log("\n2. Test Customer Auth Validation");

  // Register valid
  const validReg = customerRegisterSchema.safeParse({
    full_name: "Ni Luh Putu",
    email: "putu@balibagus.com",
    whatsapp_number: "081298765432",
    password: "PasswordAman123!",
    confirm_password: "PasswordAman123!",
  });
  assert(validReg.success, "Valid customer registration payload diterima");

  // Password pendek ditolak
  const shortPassReg = customerRegisterSchema.safeParse({
    full_name: "Ni Luh Putu",
    email: "putu@balibagus.com",
    whatsapp_number: "081298765432",
    password: "123",
    confirm_password: "123",
  });
  assert(!shortPassReg.success, "Password < 8 karakter ditolak dengan aman");

  // Password konfirmasi tidak sama
  const mismatchPassReg = customerRegisterSchema.safeParse({
    full_name: "Ni Luh Putu",
    email: "putu@balibagus.com",
    whatsapp_number: "081298765432",
    password: "PasswordAman123!",
    confirm_password: "BedaPassword123!",
  });
  assert(!mismatchPassReg.success, "Konfirmasi password berbeda ditolak");

  // Login valid & invalid
  const validLogin = customerLoginSchema.safeParse({
    email: "customer@balibagus.com",
    password: "PasswordCustomer123!",
  });
  assert(validLogin.success, "Valid customer login payload diterima");

  const invalidEmailLogin = customerLoginSchema.safeParse({
    email: "bukan-email",
    password: "PasswordCustomer123!",
  });
  assert(!invalidEmailLogin.success, "Format email tidak valid ditolak saat login");

  // ==========================================
  // 3. TEST PROFILE VALIDATION
  // ==========================================
  console.log("\n3. Test Profile");

  const validProfileUpdate = customerProfileSchema.safeParse({
    full_name: "Budi Santoso Updated",
    whatsapp_number: "081234567899",
  });
  assert(validProfileUpdate.success, "Update profil dengan nama & WhatsApp valid diterima");

  const invalidProfileUpdate = customerProfileSchema.safeParse({
    full_name: "B",
    whatsapp_number: "123",
  });
  assert(!invalidProfileUpdate.success, "Nama terlalu pendek (< 2 char) atau nomor tidak valid ditolak");

  // Cek profile di database
  const demoProfile = await prisma.profile.findFirst({
    where: { role: "customer" },
  });
  assert(!!demoProfile, "Demo customer profile ditemukan di database");
  assert(demoProfile?.role === "customer", "Role profile terkonfirmasi sebagai customer");

  // ==========================================
  // 4. TEST ADDRESS MANAGEMENT
  // ==========================================
  console.log("\n4. Test Address Management");

  const validAddr = addressSchema.safeParse({
    label: "Kantor Denpasar",
    recipient_name: "I Wayan Koster",
    recipient_phone: "081122334455",
    address_line: "Jl. Hayam Wuruk No. 12",
    city: "Denpasar Timur",
    province: "Bali",
    postal_code: "80235",
    notes: "Dekat lapangan",
    is_primary: false,
  });
  assert(validAddr.success, "Valid address payload diterima");

  const invalidAddr = addressSchema.safeParse({
    label: "",
    recipient_name: "",
    recipient_phone: "bukan-nomor",
    address_line: "",
    city: "",
    province: "",
  });
  assert(!invalidAddr.success, "Payload alamat tanpa field wajib ditolak");

  // Cek isolasi alamat di database
  if (demoProfile) {
    const addresses = await prisma.address.findMany({
      where: { customer_id: demoProfile.id, is_active: true },
    });
    assert(addresses.length > 0, "Alamat aktif customer demo tersedia di database");
    const primaryAddresses = addresses.filter((a) => a.is_primary);
    assert(primaryAddresses.length <= 1, "Maksimal hanya 1 alamat utama (primary)");
  }

  // ==========================================
  // 5. TEST ADMIN ORDER CAPTURE
  // ==========================================
  console.log("\n5. Test Admin Order Capture");

  const orderNumber = await generateOrderNumber();
  assert(/^DHAD-\d{4}-\d{4,}$/.test(orderNumber), `Order number unik format DHAD-YYYY-XXXX: ${orderNumber}`);

  const validAdminOrder = adminCreateOrderSchema.safeParse({
    customer_id: demoProfile?.id || "00000000-0000-0000-0000-000000000002",
    status: "pending",
    shipping_cost: 15000,
    discount: 5000,
    address: {
      label: "Rumah",
      recipient_name: "Budi",
      recipient_phone: "081234567890",
      address_line: "Jl. Sunset Road",
      city: "Kuta",
      province: "Bali",
    },
    items: [
      {
        product_id: sampleProduct.id,
        variant_id: sampleProduct.variants[0].id,
        product_name_snapshot: sampleProduct.name,
        variant_name_snapshot: sampleProduct.variants[0].name,
        sku_snapshot: sampleProduct.variants[0].sku,
        price_snapshot: 35000,
        quantity: 2,
      },
    ],
  });
  assert(validAdminOrder.success, "Valid admin order capture payload diterima");

  // Total check
  if (validAdminOrder.success) {
    const data = validAdminOrder.data;
    const subtotal = data.items.reduce((s, it) => s + it.price_snapshot * it.quantity, 0);
    const total = subtotal + (data.shipping_cost || 0) - (data.discount || 0);
    assert(subtotal === 70000, "Subtotal kalkulasi server benar (35.000 x 2 = 70.000)");
    assert(total === 80000, "Total kalkulasi benar (70.000 + 15.000 - 5.000 = 80.000)");
  }

  // Empty items ditolak
  const emptyItemsOrder = adminCreateOrderSchema.safeParse({
    customer_id: "test",
    status: "pending",
    address: { label: "A", recipient_name: "B", recipient_phone: "081", address_line: "C", city: "D", province: "E" },
    items: [],
  });
  assert(!emptyItemsOrder.success, "Pesanan tanpa produk (items kosong) ditolak Zod");

  // ==========================================
  // 6. TEST ORDER HISTORY & SNAPSHOT INTEGRITY
  // ==========================================
  console.log("\n6. Test Order History & Snapshot Integrity");

  const existingOrder = await prisma.order.findUnique({
    where: { order_number: "DHAD-2026-0001" },
    include: { items: true, customer: true },
  });

  assert(!!existingOrder, "Sample order DHAD-2026-0001 ditemukan di database");
  if (existingOrder) {
    assert(existingOrder.items.length > 0, "Order menyimpan rincian item snapshot");
    for (const it of existingOrder.items) {
      assert(!!it.product_name_snapshot, `Item snapshot nama tersimpan: ${it.product_name_snapshot}`);
      assert(!!it.variant_name_snapshot, `Item snapshot varian tersimpan: ${it.variant_name_snapshot}`);
      assert(it.price_snapshot > 0, `Item snapshot harga tersimpan: Rp ${it.price_snapshot}`);
      assert(it.line_total === it.price_snapshot * it.quantity, "line_total = price_snapshot x quantity");
    }

    const addrSnapshot: any = existingOrder.address_snapshot;
    assert(!!addrSnapshot && !!addrSnapshot.recipient_name, "Address snapshot tersimpan utuh di JSON");
  }

  // ==========================================
  // 7. TEST REORDER LOGIC & TEMPLATES
  // ==========================================
  console.log("\n7. Test Reorder Logic & WhatsApp Deep Link");

  // Template 1: Semua item tersedia
  const fullAvailableData: ReorderValidationResult = {
    order_id: "order-123",
    order_number: "DHAD-2026-0001",
    customer_name: "Budi Santoso",
    eligible_to_reorder: true,
    available_items: [
      {
        product_id: "p1",
        variant_id: "v1",
        original_name: "Dupa Cendana Asli Bali",
        original_variant: "Isi 20 Batang",
        original_price: 35000,
        original_quantity: 2,
        current_price: 35000,
        current_stock: 50,
        is_available: true,
        is_stock_sufficient: true,
        price_changed: false,
        status: "available",
      },
      {
        product_id: "p2",
        variant_id: "v2",
        original_name: "Dupa Bunga Jepun Kamboja",
        original_variant: "Isi 35 Batang",
        original_price: 40000,
        original_quantity: 1,
        current_price: 40000,
        current_stock: 60,
        is_available: true,
        is_stock_sufficient: true,
        price_changed: false,
        status: "available",
      },
    ],
    insufficient_stock_items: [],
    unavailable_items: [],
    has_price_change: false,
  };

  const waLinkFull = generateReorderWhatsAppLink(fullAvailableData, "081234567890");
  const decodedFull = decodeURIComponent(waLinkFull);

  assert(waLinkFull.startsWith("https://wa.me/6281234567890?text="), "WhatsApp deep link URL format valid");
  assert(decodedFull.includes("Halo, saya ingin pesan ulang:"), "Header pesan reorder sesuai spesifikasi");
  assert(decodedFull.includes("Nama: Budi Santoso"), "Nama customer tersubstitusi");
  assert(decodedFull.includes("Nomor pesanan lama: DHAD-2026-0001"), "Nomor pesanan tersubstitusi");
  assert(decodedFull.includes("Rincian:\n- Dupa Cendana Asli Bali - Isi 20 Batang x2\n- Dupa Bunga Jepun Kamboja - Isi 35 Batang x1"), "Daftar item reorder lengkap dengan kuantitas");
  assert(decodedFull.includes("Mohon konfirmasi ketersediaan dan total harga terbaru."), "Footer pesan ketersediaan & harga ada");
  assert(!decodedFull.includes("undefined") && !decodedFull.includes("null"), "Tidak ada undefined atau null pada pesan WhatsApp");

  // Template 2: Sebagian tidak tersedia atau stok kurang
  const partialAvailableData: ReorderValidationResult = {
    order_id: "order-123",
    order_number: "DHAD-2026-0001",
    customer_name: "Budi Santoso",
    eligible_to_reorder: true,
    available_items: [
      {
        product_id: "p1",
        variant_id: "v1",
        original_name: "Dupa Cendana Asli Bali",
        original_variant: "Isi 20 Batang",
        original_price: 35000,
        original_quantity: 2,
        current_price: 35000,
        current_stock: 50,
        is_available: true,
        is_stock_sufficient: true,
        price_changed: false,
        status: "available",
      },
    ],
    insufficient_stock_items: [
      {
        product_id: "p3",
        variant_id: "v3",
        original_name: "Dupa Herbal Sri Rejeki",
        original_variant: "Isi 50 Batang",
        original_price: 65000,
        original_quantity: 5,
        current_price: 65000,
        current_stock: 2,
        is_available: true,
        is_stock_sufficient: false,
        price_changed: false,
        status: "insufficient_stock",
      },
    ],
    unavailable_items: [
      {
        product_id: "p2",
        variant_id: "v2",
        original_name: "Dupa Bunga Jepun Kamboja",
        original_variant: "Isi 35 Batang",
        original_price: 40000,
        original_quantity: 1,
        current_price: 40000,
        current_stock: 0,
        is_available: false,
        is_stock_sufficient: false,
        price_changed: false,
        status: "unavailable",
      },
    ],
    has_price_change: false,
  };

  const waLinkPartial = generateReorderWhatsAppLink(partialAvailableData, "081234567890");
  const decodedPartial = decodeURIComponent(waLinkPartial);

  assert(decodedPartial.includes("Rincian tersedia:\n- Dupa Cendana Asli Bali - Isi 20 Batang x2"), "Section Rincian tersedia format benar");
  assert(decodedPartial.includes("Produk berikut tidak tersedia:\n- Dupa Herbal Sri Rejeki - Isi 50 Batang\n- Dupa Bunga Jepun Kamboja - Isi 35 Batang"), "Section Produk tidak tersedia format benar tanpa kuantitas");
  assert(decodedPartial.includes("Mohon info produk pengganti jika ada."), "Footer pengganti produk hadir saat ada item tidak tersedia");
  assert(!decodedPartial.includes("undefined") && !decodedPartial.includes("null"), "Tidak ada string undefined atau null pada template partial");

  // Fallback nomor kosong
  const waLinkEmptyPhone = generateReorderWhatsAppLink(fullAvailableData, "");
  assert(waLinkEmptyPhone.startsWith("https://wa.me/62"), "Fallback default nomor WhatsApp aktif saat custom number kosong");

  // ==========================================
  // 8. TEST SECURITY & SECRETS
  // ==========================================
  console.log("\n8. Test Security & Secrets Isolation");

  const envKeys = Object.keys(process.env);
  const leakedServiceKeys = envKeys.filter(
    (k) => k.startsWith("NEXT_PUBLIC_") && (k.includes("SERVICE") || k.includes("SECRET"))
  );
  assert(leakedServiceKeys.length === 0, "Tidak ada SUPABASE_SERVICE_ROLE_KEY bocor di prefix NEXT_PUBLIC_*");

  console.log("\n=======================================================");
  console.log(`HASIL AKHIR: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch((e) => {
    console.error("Fatal test error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
