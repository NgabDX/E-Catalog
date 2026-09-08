"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  WholesaleTierItem,
  WholesaleFormulaConfig,
  BaliShippingZoneItem,
  WholesaleOrderItem,
  WholesaleCalculationResult,
} from "@/types/wholesale";
import { calculateWholesaleOrder } from "@/lib/actions/wholesale";
import { createWholesaleNegotiation } from "@/lib/actions/negotiation";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import {
  Sparkles,
  Store,
  MapPin,
  TrendingUp,
  Percent,
  Truck,
  MessageCircle,
  Handshake,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Phone,
  HelpCircle,
  Calculator,
  Gift,
} from "lucide-react";

interface Props {
  initialConfig: WholesaleFormulaConfig;
  initialTiers: WholesaleTierItem[];
  initialZones: BaliShippingZoneItem[];
  whatsappNumber: string;
}

// Preset Dupa Grosir Khas Bali
const PRESET_DUPA_GROSIR = [
  {
    id: "grosir-cendana-28",
    name: "Dupa Abu Dingin - Cendana Asli Bali",
    aroma: "Cendana Super",
    stick_length: "28 cm",
    stick_color: "Merah",
    description: "Aroma kayu cendana murni persembahyangan sakral, abu dingin seketika mendingin di kulit.",
    estimated_sticks: "± 650 batang / Kg",
    default_qty: 10,
  },
  {
    id: "grosir-gaharu-32",
    name: "Dupa Abu Dingin - Gaharu Majegau",
    aroma: "Gaharu & Majegau",
    stick_length: "32 cm",
    stick_color: "Hitam",
    description: "Aroma mistik hangat khas kayu majegau Bali, durasi nyala 2 jam lebih.",
    estimated_sticks: "± 500 batang / Kg",
    default_qty: 10,
  },
  {
    id: "grosir-melati-28",
    name: "Dupa Abu Dingin - Melati Keraton",
    aroma: "Melati Segar",
    stick_length: "28 cm",
    stick_color: "Merah",
    description: "Keharuman bunga melati semerbak lembut, tidak pedih di mata.",
    estimated_sticks: "± 650 batang / Kg",
    default_qty: 5,
  },
  {
    id: "grosir-cempaka-28",
    name: "Dupa Abu Dingin - Cempaka Kuning Bali",
    aroma: "Bunga Cempaka",
    stick_length: "28 cm",
    stick_color: "Kuning",
    description: "Aroma bunga khas upacara Yadnya Bali dengan wangi tahan lama.",
    estimated_sticks: "± 650 batang / Kg",
    default_qty: 5,
  },
  {
    id: "grosir-mentah-28",
    name: "Dupa Mentah Polosan (Tanpa Wangi)",
    aroma: "Polos / Natural",
    stick_length: "28 cm",
    stick_color: "Natural",
    description: "Stik dupa mentah siap celup untuk produsen & pengrajin dupa lokal Bali.",
    estimated_sticks: "± 700 batang / Kg",
    default_qty: 0,
  },
];

export function BulkOrderClient({
  initialConfig,
  initialTiers,
  initialZones,
  whatsappNumber,
}: Props) {
  const router = useRouter();
  const { showToast } = useToast();

  // Selected quantities for each dupa item
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "grosir-cendana-28": 10,
    "grosir-gaharu-32": 10,
    "grosir-melati-28": 5,
    "grosir-cempaka-28": 5,
    "grosir-mentah-28": 0,
  });

  const [selectedRegency, setSelectedRegency] = useState("Gianyar");
  const [isCash, setIsCash] = useState(true);
  const [calcResult, setCalcResult] = useState<WholesaleCalculationResult | null>(null);
  const [isLoadingCalc, setIsLoadingCalc] = useState(false);

  // Negotiation Modal States
  const [isNegoModalOpen, setIsNegoModalOpen] = useState(false);
  const [shopName, setShopName] = useState("");
  const [picName, setPicName] = useState("");
  const [buyerWa, setBuyerWa] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [itemTargetPrices, setItemTargetPrices] = useState<Record<string, number>>({});
  const [flatTargetPrice, setFlatTargetPrice] = useState<number>(55000);
  const [shippingOption, setShippingOption] = useState("cargo_bali");
  const [negoNotes, setNegoNotes] = useState("");
  const [isSubmittingNego, setIsSubmittingNego] = useState(false);

  // Initialize item target prices when active tier updates
  useEffect(() => {
    if (calcResult?.active_tier) {
      const defaultPrice = Math.max(45000, calcResult.active_tier.price_per_kg - 4000);
      setFlatTargetPrice(defaultPrice);
      setItemTargetPrices((prev) => {
        const next: Record<string, number> = { ...prev };
        PRESET_DUPA_GROSIR.forEach((item) => {
          if (!next[item.id]) {
            next[item.id] = defaultPrice;
          }
        });
        return next;
      });
    }
  }, [calcResult?.active_tier?.price_per_kg]);

  // Re-calculate order whenever quantities, regency, or cash toggle changes
  const runCalculation = async () => {
    setIsLoadingCalc(true);
    try {
      const activeItems: WholesaleOrderItem[] = PRESET_DUPA_GROSIR.map((item) => ({
        product_id: item.id,
        name: item.name,
        aroma: item.aroma,
        stick_length: item.stick_length,
        stick_color: item.stick_color,
        quantity_kg: quantities[item.id] || 0,
      })).filter((it) => it.quantity_kg > 0);

      const result = await calculateWholesaleOrder(activeItems, {
        regency: selectedRegency,
        is_cash_payment: isCash,
      });

      setCalcResult(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingCalc(false);
    }
  };

  useEffect(() => {
    runCalculation();
  }, [quantities, selectedRegency, isCash]);

  const handleQtyChange = (id: string, delta: number) => {
    const current = quantities[id] || 0;
    const next = Math.max(0, current + delta);
    setQuantities({ ...quantities, [id]: next });
  };

  const handleQtyInput = (id: string, value: string) => {
    const num = Math.max(0, parseInt(value, 10) || 0);
    setQuantities({ ...quantities, [id]: num });
  };

  // Next Tier calculation for Progress Bar
  const activeTiers = initialTiers.filter((t) => t.is_active).sort((a, b) => a.min_kg - b.min_kg);
  const totalWeight = calcResult?.total_weight_kg || 0;
  const currentTierIndex = activeTiers.findIndex((t) => {
    const max = t.max_kg ?? Infinity;
    return totalWeight >= t.min_kg && totalWeight <= max;
  });

  const nextTier =
    currentTierIndex !== -1 && currentTierIndex < activeTiers.length - 1
      ? activeTiers[currentTierIndex + 1]
      : null;
  const kgNeededForNextTier = nextTier ? Math.max(0, nextTier.min_kg - totalWeight) : 0;

  // Generate WhatsApp PO message
  const handleSendWhatsAppPo = () => {
    if (!calcResult || calcResult.total_weight_kg === 0) {
      showToast("Kuantitas pesanan masih kosong. Silakan isi kiloan dupa terlebih dahulu.", "error");
      return;
    }

    const cleanWa = whatsappNumber.replace(/\D/g, "");
    let msg = `*PURCHASE ORDER (PO) GROSIR DUPA KILOAN*\n`;
    msg += `----------------------------------------\n`;
    msg += `Pabrik: Bali Bagus Dupa Harum\n`;
    msg += `Tujuan Kirim: Kab. ${selectedRegency}, Bali\n`;
    msg += `Metode Bayar: ${isCash ? "Tunai / Transfer Langsung (Diskon 2%)" : "Tempo Toko"}\n\n`;
    msg += `*RINCIAN ITEM PESANAN KILOAN:*\n`;

    calcResult.items.forEach((it, idx) => {
      msg += `${idx + 1}. ${it.name} (${it.stick_length})\n`;
      msg += `   • Aroma: ${it.aroma} (Stik ${it.stick_color})\n`;
      msg += `   • Volume: ${it.quantity_kg} Kg @ ${formatRupiah(it.price_per_kg)} = ${formatRupiah(it.subtotal)}\n`;
    });

    msg += `\n----------------------------------------\n`;
    msg += `Total Volume: *${calcResult.total_weight_kg} Kg* (${calcResult.active_tier?.name || "Grosir"})\n`;
    msg += `Subtotal: ${formatRupiah(calcResult.gross_subtotal)}\n`;

    if (calcResult.cash_discount_amount > 0) {
      msg += `Diskon Tunai: -${formatRupiah(calcResult.cash_discount_amount)}\n`;
    }
    if (calcResult.bonus_kg > 0) {
      msg += `Bonus Kiloan: +${calcResult.bonus_kg} Kg Dupa Tester (Gratis)\n`;
    }

    msg += `Ongkir (${selectedRegency}): ${calcResult.is_free_shipping ? "GRATIS ONGKIR" : formatRupiah(calcResult.shipping_cost)}\n`;
    if (calcResult.rounding_adjustment > 0) {
      msg += `Diskon Pembulatan: -${formatRupiah(calcResult.rounding_adjustment)}\n`;
    }
    msg += `*GRAND TOTAL TAGIHAN: ${formatRupiah(calcResult.grand_total)}*\n`;
    msg += `----------------------------------------\n`;
    msg += `Mohon konfirmasi ketersediaan stok dan jadwal pengiriman ke toko kami. Terima kasih.`;

    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/${cleanWa}?text=${encoded}`, "_blank");
  };

  const handleApplyFlatTarget = (price: number) => {
    setFlatTargetPrice(price);
    const updated: Record<string, number> = {};
    PRESET_DUPA_GROSIR.forEach((item) => {
      updated[item.id] = price;
    });
    setItemTargetPrices(updated);
    showToast(`Target harga Rp ${price.toLocaleString("id-ID")}/kg diterapkan ke semua varian`, "info");
  };

  const handleItemTargetChange = (id: string, val: number) => {
    setItemTargetPrices((prev) => ({
      ...prev,
      [id]: Math.max(0, val),
    }));
  };

  // Submit Negotiation
  const handleSubmitNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName || !picName || !buyerWa) {
      showToast("Mohon lengkapi nama toko, nama PIC, dan nomor WhatsApp.", "error");
      return;
    }

    if (!calcResult || calcResult.total_weight_kg === 0) {
      showToast("Mohon isi kuantitas kiloan sebelum mengajukan negosiasi.", "error");
      return;
    }

    setIsSubmittingNego(true);
    try {
      const activeItems = PRESET_DUPA_GROSIR.map((item) => {
        const qty = quantities[item.id] || 0;
        const target = itemTargetPrices[item.id] || flatTargetPrice || 55000;
        return {
          product_id: item.id,
          product_name: item.name,
          aroma_name: item.aroma,
          stick_length: item.stick_length,
          stick_color: item.stick_color,
          quantity_kg: qty,
          target_price_per_kg: target,
        };
      }).filter((it) => it.quantity_kg > 0);

      const totalTargetVal = activeItems.reduce((s, it) => s + (it.target_price_per_kg * it.quantity_kg), 0);
      const avgTarget = Math.round(totalTargetVal / (totalWeight || 1));

      const res = await createWholesaleNegotiation({
        shop_name: shopName,
        pic_name: picName,
        whatsapp_number: buyerWa,
        regency: selectedRegency,
        address: buyerAddress || `Kabupaten ${selectedRegency}, Bali`,
        shipping_option: shippingOption,
        requested_price_per_kg: avgTarget,
        notes: negoNotes,
        items: activeItems,
      });

      if (!res.success) throw new Error(res.error);

      showToast("Pengajuan negosiasi berhasil! Mengalihkan ke Ruang Negosiasi...", "success");
      setIsNegoModalOpen(false);
      router.push(`/nego/${res.token}`);
    } catch (err: any) {
      showToast(err?.message || "Gagal mengajukan negosiasi.", "error");
    } finally {
      setIsSubmittingNego(false);
    }
  };

  // Negotiation Modal Preview Calculations
  const activeSelectedItems = PRESET_DUPA_GROSIR.filter((item) => (quantities[item.id] || 0) > 0);
  const modalTargetTotal = activeSelectedItems.reduce(
    (s, it) => s + ((itemTargetPrices[it.id] || flatTargetPrice || 55000) * (quantities[it.id] || 0)),
    0
  );
  const modalAvgTargetPrice = totalWeight > 0 ? Math.round(modalTargetTotal / totalWeight) : 0;
  const modalNormalSubtotal = calcResult?.gross_subtotal || 0;
  const modalPotentialSavings = Math.max(0, modalNormalSubtotal - modalTargetTotal);

  return (
    <div className="space-y-10 py-4">
      {/* 1. Hero Editorial Section */}
      <section className="relative rounded-3xl bg-canvas-night text-on-dark border border-canvas-border-dark overflow-hidden p-8 sm:p-12 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent pointer-events-none" />

        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-canvas-surface-dark border border-canvas-border-dark text-xs font-semibold text-primary-on-dark">
            <Store className="w-3.5 h-3.5" />
            <span>Katalog Grosir B2B & Toko Lokal Bali</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-light text-on-dark tracking-tight leading-tight">
            Pusat Dupa Kiloan <br />
            <span className="italic font-normal text-primary-on-dark">Abu Dingin Asli Bali</span>
          </h1>

          <p className="text-xs sm:text-sm text-shade-40 leading-relaxed font-sans font-light">
            Didedikasikan untuk toko alat sembahyang, agen yadnya, pedagang pasar tradisional, dan griya di seluruh 9 Kabupaten di Pulau Bali. Dapatkan harga berjenjang partai besar, jaminan abu dingin aman, dan fasilitas negosiasi harga langsung dengan pabrik.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-shade-30">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Harga Tier Otomatis</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Gratis Ongkir Se-Bali</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Fasilitas Nego B2B</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Tier Progress Bar & Motivation Banner */}
      {nextTier && kgNeededForNextTier > 0 && (
        <div className="bg-gradient-to-r from-primary/10 via-canvas-card to-primary/5 rounded-2xl border border-primary/20 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-primary font-serif font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Peluang Diskon Partai Besar!</span>
            </div>
            <p className="text-xs text-ink-muted">
              Total pesanan Anda saat ini <strong>{totalWeight} Kg</strong>. Tambah <strong className="text-primary">{kgNeededForNextTier} Kg</strong> lagi untuk mendapatkan harga <strong className="text-primary">{nextTier.name} ({formatRupiah(nextTier.price_per_kg)}/kg)</strong>!
            </p>
          </div>

          <div className="w-full sm:w-48 bg-canvas-border rounded-full h-3 overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300 rounded-full"
              style={{ width: `${Math.min(100, (totalWeight / nextTier.min_kg) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* 3. Main Ordering Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Quick Matrix Order Table */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-canvas-card rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
            <div className="p-5 border-b border-canvas-border bg-canvas-light flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif font-bold text-ink text-base">
                  1. Form Input Kuantitas Kiloan (Matrix Order)
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Masukkan jumlah kilogram untuk tiap varian dupa yang ingin dipesan toko Anda.
                </p>
              </div>
              <span className="text-xs font-bold text-primary px-3 py-1 bg-primary/10 rounded-full self-start">
                Total: {totalWeight} Kg
              </span>
            </div>

            <div className="divide-y divide-canvas-border">
              {PRESET_DUPA_GROSIR.map((dupa) => {
                const qty = quantities[dupa.id] || 0;
                return (
                  <div
                    key={dupa.id}
                    className={`p-5 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      qty > 0 ? "bg-primary/5" : "hover:bg-canvas-light/40"
                    }`}
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-bold text-ink text-sm">{dupa.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            dupa.stick_color === "Hitam"
                              ? "bg-stone-900 text-white border-stone-800"
                              : dupa.stick_color === "Merah"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          Stik {dupa.stick_color} • {dupa.stick_length}
                        </span>
                      </div>

                      <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                        {dupa.description}
                      </p>

                      <div className="text-[11px] text-ink-subtle flex items-center gap-2">
                        <span>Aroma: <strong>{dupa.aroma}</strong></span>
                        <span>•</span>
                        <span>Estimasi: {dupa.estimated_sticks}</span>
                      </div>
                    </div>

                    {/* Quantity Stepper Input */}
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(dupa.id, -5)}
                        className="w-8 h-8 rounded-lg border border-canvas-border bg-canvas-light hover:bg-canvas-border text-ink font-bold flex items-center justify-center text-sm transition"
                        title="Kurang 5 Kg"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(dupa.id, -1)}
                        className="w-8 h-8 rounded-lg border border-canvas-border bg-canvas-light hover:bg-canvas-border text-ink font-bold flex items-center justify-center text-sm transition"
                        title="Kurang 1 Kg"
                      >
                        -
                      </button>

                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={qty}
                          onChange={(e) => handleQtyInput(dupa.id, e.target.value)}
                          className="w-16 px-2 py-1.5 text-center text-sm font-bold text-ink rounded-xl border border-canvas-border bg-canvas-card focus:outline-none focus:border-primary"
                        />
                        <span className="text-xs font-semibold text-ink-muted">Kg</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQtyChange(dupa.id, 1)}
                        className="w-8 h-8 rounded-lg border border-canvas-border bg-canvas-light hover:bg-canvas-border text-ink font-bold flex items-center justify-center text-sm transition"
                        title="Tambah 1 Kg"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(dupa.id, 5)}
                        className="w-8 h-8 rounded-lg border border-canvas-border bg-canvas-light hover:bg-canvas-border text-ink font-bold flex items-center justify-center text-sm transition"
                        title="Tambah 5 Kg"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Logistics Selection */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-5 space-y-4 shadow-xs">
            <h2 className="font-serif font-bold text-ink text-sm flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              <span>2. Lokasi Pengiriman & Ekspedisi Kargo (Khusus Bali)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-ink-subtle font-semibold block">Kabupaten Tujuan di Bali:</label>
                <select
                  value={selectedRegency}
                  onChange={(e) => setSelectedRegency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light font-medium focus:outline-none focus:border-primary"
                >
                  {initialZones.map((z) => (
                    <option key={z.regency_name} value={z.regency_name}>
                      Kabupaten {z.regency_name} ({z.estimated_delivery_days})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-ink-subtle font-semibold block">Metode Pembayaran Toko:</label>
                <select
                  value={isCash ? "cash" : "tempo"}
                  onChange={(e) => setIsCash(e.target.value === "cash")}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light font-medium focus:outline-none focus:border-primary"
                >
                  <option value="cash">Tunai / Transfer Langsung (Diskon Ekstra 2%)</option>
                  <option value="tempo">Tempo Pembayaran / Konsinyasi Toko</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Calculation Summary & Profit Simulator */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-canvas-surface-dark text-on-dark rounded-3xl border border-canvas-border-dark p-6 sm:p-8 space-y-6 sticky top-24 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-canvas-border-dark">
              <div className="flex items-center gap-2 text-primary-on-dark">
                <Calculator className="w-5 h-5" />
                <h3 className="font-serif font-bold text-lg text-white">
                  Rekapitulasi Faktur Grosir
                </h3>
              </div>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-primary/20 text-primary-on-dark font-bold">
                {calcResult?.active_tier?.name || "Tier 1"}
              </span>
            </div>

            {/* Calculations List */}
            {calcResult && (
              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between items-center text-shade-30">
                  <span>Total Kuantitas Kiloan:</span>
                  <span className="font-bold text-white text-sm">{calcResult.total_weight_kg} Kg</span>
                </div>

                <div className="flex justify-between items-center text-shade-30">
                  <span>Harga per Kilogram (Tier):</span>
                  <span className="font-bold text-primary-on-dark text-sm">
                    {formatRupiah(calcResult.active_tier?.price_per_kg || 85000)} / Kg
                  </span>
                </div>

                <div className="flex justify-between items-center text-shade-30">
                  <span>Subtotal Produk:</span>
                  <span className="font-medium text-white">{formatRupiah(calcResult.gross_subtotal)}</span>
                </div>

                {calcResult.cash_discount_amount > 0 && (
                  <div className="flex justify-between items-center text-emerald-400">
                    <span>Diskon Tunai (2%):</span>
                    <span>-{formatRupiah(calcResult.cash_discount_amount)}</span>
                  </div>
                )}

                {calcResult.bonus_kg > 0 && (
                  <div className="flex justify-between items-center text-amber-300">
                    <span>Bonus Volume Kiloan:</span>
                    <span>+{calcResult.bonus_kg} Kg Tester (Gratis)</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-shade-30">
                  <span>Ongkos Kirim ({calcResult.shipping_zone?.regency_name}):</span>
                  <span className={calcResult.is_free_shipping ? "text-emerald-400 font-bold" : "text-white"}>
                    {calcResult.is_free_shipping
                      ? "GRATIS ONGKIR SE-BALI"
                      : formatRupiah(calcResult.shipping_cost)}
                  </span>
                </div>

                {calcResult.rounding_adjustment > 0 && (
                  <div className="flex justify-between items-center text-shade-40 text-[11px]">
                    <span>Diskon Pembulatan:</span>
                    <span>-{formatRupiah(calcResult.rounding_adjustment)}</span>
                  </div>
                )}

                {/* Grand Total */}
                <div className="p-4 rounded-2xl bg-canvas-night border border-canvas-border-dark flex justify-between items-center mt-2">
                  <span className="font-bold text-white text-sm">Grand Total Tagihan:</span>
                  <span className="font-serif font-bold text-primary-on-dark text-xl">
                    {formatRupiah(calcResult.grand_total)}
                  </span>
                </div>

                {/* Potensi Keuntungan Toko Box (Highlight Utama!) */}
                <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/40 space-y-2">
                  <div className="flex items-center gap-1.5 text-emerald-300 font-serif font-bold text-xs">
                    <TrendingUp className="w-4 h-4" />
                    <span>Kalkulator Potensi Keuntungan Toko Anda:</span>
                  </div>

                  <div className="space-y-1 text-[11px] text-emerald-200/80">
                    <div className="flex justify-between">
                      <span>Estimasi Omset Jual Eceran:</span>
                      <span className="text-white font-medium">
                        {formatRupiah(calcResult.estimated_retail_revenue)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-300 text-xs pt-1 border-t border-emerald-800/30">
                      <span>Potensi Profit Bersih Toko:</span>
                      <span className="text-sm">
                        +{formatRupiah(calcResult.estimated_shop_profit)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-emerald-400/90">
                      <span>Persentase Margin Toko:</span>
                      <span className="font-bold">{calcResult.estimated_shop_margin_percentage}%</span>
                    </div>
                  </div>
                </div>

                {/* Two Action Buttons */}
                <div className="space-y-2.5 pt-2">
                  {/* WhatsApp Order Button */}
                  <button
                    type="button"
                    onClick={handleSendWhatsAppPo}
                    className="w-full py-3.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-pressed transition shadow-xs flex items-center justify-center gap-2 text-xs"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Pesan Langsung (Kirim PO WhatsApp)</span>
                  </button>

                  {/* Negotiation Button */}
                  <button
                    type="button"
                    onClick={() => setIsNegoModalOpen(true)}
                    className="w-full py-3 rounded-xl border border-primary/40 bg-primary/10 text-primary-on-dark font-semibold hover:bg-primary/20 transition flex items-center justify-center gap-2 text-xs"
                  >
                    <Handshake className="w-4 h-4" />
                    <span>Ajukan Negosiasi per Varian Aroma</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Ajukan Negosiasi Toko (Itemized Multi-Product) */}
      {isNegoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas-card rounded-3xl border border-canvas-border max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2 text-primary">
              <Handshake className="w-6 h-6" />
              <h3 className="font-serif font-bold text-ink text-xl">
                Ajukan Negosiasi Harga B2B (Itemized)
              </h3>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              Tentukan target harga per kilogram untuk setiap jenis varian dupa yang Anda pesan agar penawaran jelas dan disetujui lebih cepat oleh pabrik.
            </p>

            <form onSubmit={handleSubmitNegotiation} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-ink">Nama Toko / Usaha *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: UD. Merta Sedana"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-ink">Nama Penanggung Jawab (PIC) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ibu Wayan Sudarsana"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-ink">Nomor WhatsApp Aktif *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 081234567890"
                    value={buyerWa}
                    onChange={(e) => setBuyerWa(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-ink">Pilihan Pengiriman Kargo</label>
                  <select
                    value={shippingOption}
                    onChange={(e) => setShippingOption(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                  >
                    <option value="cargo_bali">Ekspedisi Kargo Rekanan Bali</option>
                    <option value="factory_fleet">Armada Rutin Pengantaran Pabrik</option>
                    <option value="market_bus">Titip Angkutan / Truk Pasar (Terminal)</option>
                    <option value="self_pickup">Ambil Sendiri di Gudang Pabrik (Rp 0)</option>
                  </select>
                </div>
              </div>

              {/* Itemized Target Price Section */}
              <div className="p-4 bg-canvas-light rounded-2xl border border-canvas-border space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-canvas-border pb-2">
                  <span className="font-bold text-ink text-xs">
                    Target Harga per Jenis Aroma ({activeSelectedItems.length} Varian Dipilih):
                  </span>
                  {/* Quick Flat Application */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-ink-muted">Set Cepat:</span>
                    {[48000, 50000, 52000, 55000].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleApplyFlatTarget(p)}
                        className="px-2 py-0.5 rounded bg-canvas-card border border-canvas-border text-[10px] font-semibold text-ink hover:border-primary transition"
                      >
                        Rp {p / 1000}k
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 divide-y divide-canvas-border">
                  {activeSelectedItems.map((item) => {
                    const qty = quantities[item.id] || 0;
                    const currentTarget = itemTargetPrices[item.id] || flatTargetPrice || 55000;
                    const normalPrice = calcResult?.active_tier?.price_per_kg || 85000;

                    return (
                      <div key={item.id} className="pt-2.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="font-bold text-ink">{item.name}</div>
                          <div className="text-ink-muted text-[11px]">
                            Aroma: <strong className="text-ink">{item.aroma}</strong> | Qty: <strong>{qty} Kg</strong>
                            <span className="text-ink-subtle ml-2">(Normal: {formatRupiah(normalPrice)}/kg)</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-ink-subtle">Target (Rp/Kg):</span>
                          <input
                            type="number"
                            step={500}
                            required
                            value={currentTarget}
                            onChange={(e) => handleItemTargetChange(item.id, Number(e.target.value))}
                            className="w-28 px-2.5 py-1 text-xs font-bold text-primary rounded-xl border border-canvas-border bg-canvas-card text-right focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-ink">Alamat Lengkap Toko di Bali</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Jl. Raya Pasar Sukawati No. 12, Gianyar, Bali"
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-ink">Catatan / Alasan Penawaran (Opsional)</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Kami siap repeat order 50kg tiap 2 minggu jika deal harga ini..."
                  value={negoNotes}
                  onChange={(e) => setNegoNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                />
              </div>

              {/* Ringkasan Pengajuan Target */}
              <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-[11px] text-ink-muted space-y-1">
                <p className="font-bold text-ink">Ringkasan Pengajuan Negosiasi:</p>
                <p>• Total Volume: <strong>{totalWeight} Kg</strong> ({activeSelectedItems.length} varian aroma)</p>
                <p>• Rata-rata Target Harga: <strong className="text-primary">{formatRupiah(modalAvgTargetPrice)}/kg</strong></p>
                <p>• Total Nilai Pengajuan Toko: <strong>{formatRupiah(modalTargetTotal)}</strong> (Estimasi Hemat: +{formatRupiah(modalPotentialSavings)})</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNegoModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-canvas-light"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingNego}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
                >
                  {isSubmittingNego ? "Mengirimkan..." : "Kirim Pengajuan Nego"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
