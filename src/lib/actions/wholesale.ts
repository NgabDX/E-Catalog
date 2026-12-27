"use server";

import { prisma } from "@/lib/prisma/client";
import { revalidatePath } from "next/cache";
import { verifyAdminSession } from "./auth";
import {
  WholesaleTierItem,
  WholesaleFormulaConfig,
  BaliShippingZoneItem,
  WholesaleOrderItem,
  WholesaleCalculationResult,
} from "@/types/wholesale";

// Default Configuration
const DEFAULT_CONFIG: WholesaleFormulaConfig = {
  aggregation_mode: "accumulate_all",
  rounding_mode: "floor_1000",
  cash_discount_enabled: true,
  cash_discount_percentage: 2,
  bonus_enabled: true,
  bonus_multiplier_kg: 50,
  bonus_reward_kg: 1,
  min_order_total_kg: 5,
  min_order_per_item_kg: 1,
  benchmark_retail_price_per_kg: 95000,
  factory_cost_hpp_per_kg: 38000,
};

// Default Bali Tiers
const DEFAULT_TIERS: WholesaleTierItem[] = [
  { name: "Level 1: Ecer / Tester", min_kg: 1, max_kg: 4, price_per_kg: 85000, sort_order: 1, is_active: true },
  { name: "Level 2: Toko Kecil", min_kg: 5, max_kg: 19, price_per_kg: 72000, sort_order: 2, is_active: true },
  { name: "Level 3: Grosir Lokal Bali", min_kg: 20, max_kg: 49, price_per_kg: 62000, sort_order: 3, is_active: true },
  { name: "Level 4: Partai Besar / Distributor", min_kg: 50, max_kg: 9999, price_per_kg: 52000, sort_order: 4, is_active: true },
];

// Default 9 Bali Regencies Logistics
const DEFAULT_BALI_ZONES: BaliShippingZoneItem[] = [
  { regency_name: "Denpasar", zone_code: "ZONA_1", base_shipping_rate: 15000, rate_per_kg: 0, free_shipping_min_kg: 20, estimated_delivery_days: "Same Day / 1 Hari", is_active: true },
  { regency_name: "Badung", zone_code: "ZONA_1", base_shipping_rate: 15000, rate_per_kg: 0, free_shipping_min_kg: 20, estimated_delivery_days: "Same Day / 1 Hari", is_active: true },
  { regency_name: "Gianyar", zone_code: "ZONA_2", base_shipping_rate: 20000, rate_per_kg: 0, free_shipping_min_kg: 30, estimated_delivery_days: "1-2 Hari (Rute Pabrik)", is_active: true },
  { regency_name: "Tabanan", zone_code: "ZONA_2", base_shipping_rate: 25000, rate_per_kg: 0, free_shipping_min_kg: 30, estimated_delivery_days: "1-2 Hari (Rute Pabrik)", is_active: true },
  { regency_name: "Klungkung", zone_code: "ZONA_3", base_shipping_rate: 30000, rate_per_kg: 0, free_shipping_min_kg: 50, estimated_delivery_days: "1-2 Hari", is_active: true },
  { regency_name: "Bangli", zone_code: "ZONA_3", base_shipping_rate: 30000, rate_per_kg: 0, free_shipping_min_kg: 50, estimated_delivery_days: "1-2 Hari", is_active: true },
  { regency_name: "Karangasem", zone_code: "ZONA_3", base_shipping_rate: 35000, rate_per_kg: 0, free_shipping_min_kg: 50, estimated_delivery_days: "2 Hari / Titip Kargo", is_active: true },
  { regency_name: "Buleleng", zone_code: "ZONA_4", base_shipping_rate: 40000, rate_per_kg: 0, free_shipping_min_kg: 50, estimated_delivery_days: "2 Hari / Titip Kargo", is_active: true },
  { regency_name: "Jembrana", zone_code: "ZONA_3", base_shipping_rate: 40000, rate_per_kg: 0, free_shipping_min_kg: 50, estimated_delivery_days: "2 Hari / Titip Kargo", is_active: true },
];

// Fast circuit-breaker to avoid 10s TCP timeout hangs when local database is offline
let lastDbFailure = 0;
const DB_RETRY_INTERVAL = 30000;

function isDbTemporarilyUnavailable() {
  return Date.now() - lastDbFailure < DB_RETRY_INTERVAL;
}

function markDbFailed() {
  lastDbFailure = Date.now();
}

function markDbSuccess() {
  lastDbFailure = 0;
}

/**
 * Mengambil konfigurasi formula grosir
 */
export async function getWholesaleFormulaConfig(): Promise<WholesaleFormulaConfig> {
  if (isDbTemporarilyUnavailable()) return DEFAULT_CONFIG;
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: "wholesale_formula_config" },
    });
    markDbSuccess();
    if (setting && setting.value) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(setting.value) };
    }
    return DEFAULT_CONFIG;
  } catch {
    markDbFailed();
    return DEFAULT_CONFIG;
  }
}


/**
 * Menyimpan konfigurasi formula grosir (Admin Only)
 */
export async function saveWholesaleFormulaConfig(config: Partial<WholesaleFormulaConfig>) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  try {
    const current = await getWholesaleFormulaConfig();
    const updated = { ...current, ...config };

    await prisma.appSetting.upsert({
      where: { key: "wholesale_formula_config" },
      create: {
        key: "wholesale_formula_config",
        value: JSON.stringify(updated),
      },
      update: {
        value: JSON.stringify(updated),
      },
    });

    try {
      revalidatePath("/admin/settings/wholesale");
      revalidatePath("/grosir");
    } catch {}

    return { success: true, config: updated };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan formula: " + (err?.message || "") };
  }
}

/**
 * Mengambil daftar tier harga grosir
 */
export async function getWholesaleTiers(): Promise<WholesaleTierItem[]> {
  if (isDbTemporarilyUnavailable()) return DEFAULT_TIERS;
  try {
    const tiers = await prisma.wholesaleTier.findMany({
      where: { is_active: true },
      orderBy: { sort_order: "asc" },
    });

    markDbSuccess();
    if (tiers.length > 0) {
      return tiers;
    }
    return DEFAULT_TIERS;
  } catch {
    markDbFailed();
    return DEFAULT_TIERS;
  }
}

/**
 * Mengambil semua tier untuk editor admin
 */
export async function getAllWholesaleTiersAdmin(): Promise<WholesaleTierItem[]> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return DEFAULT_TIERS;
  }

  if (isDbTemporarilyUnavailable()) return DEFAULT_TIERS;
  try {
    const tiers = await prisma.wholesaleTier.findMany({
      orderBy: { sort_order: "asc" },
    });
    markDbSuccess();
    if (tiers.length > 0) return tiers;
    return DEFAULT_TIERS;
  } catch {
    markDbFailed();
    return DEFAULT_TIERS;
  }
}

/**
 * Menyimpan seluruh baris tier harga grosir (Admin Only)
 */
export async function saveWholesaleTiers(tiers: WholesaleTierItem[]) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.wholesaleTier.deleteMany({});
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        await tx.wholesaleTier.create({
          data: {
            name: t.name,
            min_kg: Number(t.min_kg),
            max_kg: t.max_kg ? Number(t.max_kg) : null,
            price_per_kg: Number(t.price_per_kg),
            sort_order: t.sort_order ?? i + 1,
            is_active: t.is_active ?? true,
          },
        });
      }
    });

    try {
      revalidatePath("/admin/settings/wholesale");
      revalidatePath("/grosir");
    } catch {}

    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan tier: " + (err?.message || "") };
  }
}

/**
 * Mengambil daftar tarif ongkir 9 kabupaten di Bali
 */
export async function getBaliShippingZones(): Promise<BaliShippingZoneItem[]> {
  if (isDbTemporarilyUnavailable()) return DEFAULT_BALI_ZONES;
  try {
    const zones = await prisma.baliShippingZone.findMany({
      where: { is_active: true },
      orderBy: { zone_code: "asc" },
    });
    markDbSuccess();
    if (zones.length > 0) return zones;
    return DEFAULT_BALI_ZONES;
  } catch {
    markDbFailed();
    return DEFAULT_BALI_ZONES;
  }
}


/**
 * Menyimpan tarif ongkir 9 kabupaten Bali (Admin Only)
 */
export async function saveBaliShippingZones(zones: BaliShippingZoneItem[]) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.baliShippingZone.deleteMany({});
      for (const z of zones) {
        await tx.baliShippingZone.create({
          data: {
            regency_name: z.regency_name,
            zone_code: z.zone_code,
            base_shipping_rate: Number(z.base_shipping_rate),
            rate_per_kg: Number(z.rate_per_kg || 0),
            free_shipping_min_kg: Number(z.free_shipping_min_kg || 30),
            estimated_delivery_days: z.estimated_delivery_days || "1-2 Hari",
            is_active: z.is_active ?? true,
          },
        });
      }
    });

    try {
      revalidatePath("/admin/settings/logistics");
      revalidatePath("/grosir");
    } catch {}

    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan tarif pengiriman: " + (err?.message || "") };
  }
}

/**
 * Engine Kalkulasi Pesanan Grosir Kiloan
 * Menghitung harga berjenjang, diskon tunai, bonus kilo, ongkir Bali, pembulatan, dan simulasi margin toko.
 */
export async function calculateWholesaleOrder(
  items: WholesaleOrderItem[],
  options?: {
    regency?: string;
    is_cash_payment?: boolean;
    custom_price_per_kg?: number | null; // Digunakan saat deal negosiasi global
    custom_item_prices?: Record<string, number>; // Digunakan saat deal negosiasi per item
  }
): Promise<WholesaleCalculationResult> {
  const [config, tiers, zones] = await Promise.all([
    getWholesaleFormulaConfig(),
    getWholesaleTiers(),
    getBaliShippingZones(),
  ]);

  const activeTiers = tiers.filter((t) => t.is_active).sort((a, b) => a.min_kg - b.min_kg);
  const total_weight_kg = items.reduce((sum, item) => sum + (Number(item.quantity_kg) || 0), 0);

  // 1. Tentukan Active Tier berdasarkan total bobot
  let activeTier: WholesaleTierItem | null = null;
  for (const tier of activeTiers) {
    const max = tier.max_kg !== null && tier.max_kg !== undefined ? tier.max_kg : Infinity;
    if (total_weight_kg >= tier.min_kg && total_weight_kg <= max) {
      activeTier = tier;
      break;
    }
  }

  if (!activeTier && activeTiers.length > 0) {
    activeTier = total_weight_kg > 0 ? activeTiers[activeTiers.length - 1] : activeTiers[0];
  }

  const hppPerKg = config.factory_cost_hpp_per_kg || 38000;

  // 2. Kalkulasi harga tiap item
  const processedItems = items.map((item) => {
    const qty = Number(item.quantity_kg) || 0;
    let unitPrice = activeTier?.price_per_kg || 85000;

    // Jika mode per_item
    if (config.aggregation_mode === "per_item") {
      let itemTier = activeTiers.find((t) => {
        const max = t.max_kg !== null && t.max_kg !== undefined ? t.max_kg : Infinity;
        return qty >= t.min_kg && qty <= max;
      }) || activeTiers[0];
      unitPrice = itemTier.price_per_kg;
    }

    // Override jika ada harga khusus per item ID / nama
    const itemKey = item.product_id || item.name || item.aroma;
    if (options?.custom_item_prices && itemKey && options.custom_item_prices[itemKey]) {
      unitPrice = options.custom_item_prices[itemKey];
    } else if (item.base_price_per_kg && item.base_price_per_kg > 0) {
      unitPrice = item.base_price_per_kg;
    } else if (options?.custom_price_per_kg && options.custom_price_per_kg > 0) {
      unitPrice = options.custom_price_per_kg;
    }

    const subtotal = qty * unitPrice;
    const itemCost = qty * hppPerKg;
    const itemProfit = Math.max(0, subtotal - itemCost);
    const itemMarginPct = subtotal > 0 ? (itemProfit / subtotal) * 100 : 0;

    return {
      ...item,
      price_per_kg: unitPrice,
      subtotal,
      hpp_per_kg: hppPerKg,
      item_profit: itemProfit,
      item_margin_pct: Math.round(itemMarginPct * 10) / 10,
    };
  });


  const gross_subtotal = processedItems.reduce((sum, it) => sum + it.subtotal, 0);

  // 3. Diskon Pembayaran Tunai / Langsung (Cash Discount)
  let cash_discount_amount = 0;
  if (config.cash_discount_enabled && options?.is_cash_payment !== false) {
    cash_discount_amount = Math.round((gross_subtotal * config.cash_discount_percentage) / 100);
  }

  // 4. Bonus Kiloan Gratis
  let bonus_kg = 0;
  if (config.bonus_enabled && config.bonus_multiplier_kg > 0 && total_weight_kg >= config.bonus_multiplier_kg) {
    const multiplierCount = Math.floor(total_weight_kg / config.bonus_multiplier_kg);
    bonus_kg = multiplierCount * config.bonus_reward_kg;
  }

  // 5. Kalkulasi Ongkos Kirim Bali
  const selectedZone = zones.find(
    (z) => z.regency_name.toLowerCase() === (options?.regency || "Denpasar").toLowerCase()
  ) || zones[0];

  let shipping_cost = 0;
  let is_free_shipping = false;

  if (selectedZone) {
    if (total_weight_kg >= selectedZone.free_shipping_min_kg) {
      is_free_shipping = true;
      shipping_cost = 0;
    } else {
      shipping_cost = selectedZone.base_shipping_rate + (selectedZone.rate_per_kg * total_weight_kg);
    }
  }

  // 6. Subtotal Sebelum Pembulatan
  const raw_total = gross_subtotal - cash_discount_amount + shipping_cost;

  // 7. Pembulatan Harga
  let grand_total = raw_total;
  let rounding_adjustment = 0;
  let unique_transfer_code = 0;

  if (config.rounding_mode === "floor_1000") {
    grand_total = Math.floor(raw_total / 1000) * 1000;
    rounding_adjustment = raw_total - grand_total; // Potongan ramah toko
  } else if (config.rounding_mode === "round_1000") {
    grand_total = Math.round(raw_total / 1000) * 1000;
    rounding_adjustment = raw_total - grand_total;
  } else if (config.rounding_mode === "unique_code") {
    unique_transfer_code = Math.floor(100 + Math.random() * 899);
    grand_total = Math.floor(raw_total / 1000) * 1000 + unique_transfer_code;
  }

  // 8. Simulasi Keuntungan Toko Pembeli
  const estimated_retail_revenue = total_weight_kg * config.benchmark_retail_price_per_kg;
  const estimated_shop_profit = Math.max(0, estimated_retail_revenue - grand_total);
  const estimated_shop_margin_percentage =
    estimated_retail_revenue > 0 ? (estimated_shop_profit / estimated_retail_revenue) * 100 : 0;

  // 9. Estimasi Profit Pabrik (Internal)
  const factory_cost = total_weight_kg * config.factory_cost_hpp_per_kg;
  const factory_estimated_profit = Math.max(0, (gross_subtotal - cash_discount_amount) - factory_cost);

  return {
    items: processedItems,
    total_weight_kg,
    active_tier: activeTier,
    gross_subtotal,
    cash_discount_amount,
    bonus_kg,
    shipping_zone: selectedZone || null,
    shipping_cost,
    is_free_shipping,
    rounding_adjustment,
    grand_total: Math.max(0, grand_total),
    unique_transfer_code,
    estimated_retail_revenue,
    estimated_shop_profit,
    estimated_shop_margin_percentage: Math.round(estimated_shop_margin_percentage * 10) / 10,
    factory_estimated_profit,
  };
}
