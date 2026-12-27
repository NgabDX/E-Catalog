"use client";

import React, { useState } from "react";
import {
  WholesaleTierItem,
  WholesaleFormulaConfig,
  WholesaleCalculationResult,
} from "@/types/wholesale";
import {
  saveWholesaleFormulaConfig,
  saveWholesaleTiers,
  calculateWholesaleOrder,
} from "@/lib/actions/wholesale";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import {
  Calculator,
  Save,
  Plus,
  Trash2,
  Settings2,
  TrendingUp,
  Percent,
  Gift,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

interface Props {
  initialConfig: WholesaleFormulaConfig;
  initialTiers: WholesaleTierItem[];
}

export function WholesaleSettingsClient({ initialConfig, initialTiers }: Props) {
  const { showToast } = useToast();
  const [config, setConfig] = useState<WholesaleFormulaConfig>(initialConfig);
  const [tiers, setTiers] = useState<WholesaleTierItem[]>(initialTiers);
  const [isSaving, setIsSaving] = useState(false);

  // Live Simulator States
  const [simQtyAroma1, setSimQtyAroma1] = useState(25);
  const [simQtyAroma2, setSimQtyAroma2] = useState(25);
  const [simRegency, setSimRegency] = useState("Gianyar");
  const [simIsCash, setSimIsCash] = useState(true);
  const [simResult, setSimResult] = useState<WholesaleCalculationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const handleAddTier = () => {
    const lastTier = tiers[tiers.length - 1];
    const newMin = lastTier ? (lastTier.max_kg ? lastTier.max_kg + 1 : lastTier.min_kg + 20) : 1;
    const newTier: WholesaleTierItem = {
      name: `Level ${tiers.length + 1}: Tier Baru`,
      min_kg: newMin,
      max_kg: newMin + 29,
      price_per_kg: lastTier ? Math.max(30000, lastTier.price_per_kg - 5000) : 75000,
      sort_order: tiers.length + 1,
      is_active: true,
    };
    setTiers([...tiers, newTier]);
  };

  const handleRemoveTier = (index: number) => {
    if (tiers.length <= 1) {
      showToast("Minimal harus ada 1 tier harga aktif.", "error");
      return;
    }
    setTiers(tiers.filter((_, idx) => idx !== index));
  };

  const handleTierChange = (index: number, field: keyof WholesaleTierItem, value: any) => {
    const updated = [...tiers];
    updated[index] = { ...updated[index], [field]: value };
    setTiers(updated);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const [resConfig, resTiers] = await Promise.all([
        saveWholesaleFormulaConfig(config),
        saveWholesaleTiers(tiers),
      ]);

      if (!resConfig.success) throw new Error(resConfig.error);
      if (!resTiers.success) throw new Error(resTiers.error);

      showToast("Seluruh pengaturan rumus & tier harga grosir berhasil disimpan!", "success");
    } catch (err: any) {
      showToast(err?.message || "Gagal menyimpan pengaturan.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    try {
      const result = await calculateWholesaleOrder(
        [
          {
            name: "Dupa Cendana Bali 28cm",
            aroma: "Cendana Super",
            stick_length: "28 cm",
            stick_color: "Merah",
            quantity_kg: simQtyAroma1,
          },
          {
            name: "Dupa Gaharu Majegau 32cm",
            aroma: "Gaharu Super",
            stick_length: "32 cm",
            stick_color: "Hitam",
            quantity_kg: simQtyAroma2,
          },
        ],
        {
          regency: simRegency,
          is_cash_payment: simIsCash,
        }
      );
      setSimResult(result);
    } catch (err: any) {
      showToast("Simulasi gagal: " + err?.message, "error");
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Save Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-canvas-border">
        <div>
          <h1 className="text-2xl font-serif font-bold text-ink">
            Pengaturan Rumus & Tier Harga Grosir Kiloan
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Ubah rentang berat kilogram, harga bertingkat, mode perhitungan akumulasi, dan pembulatan harga secara fleksibel.
          </p>
        </div>
        <button
          onClick={handleSaveAll}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan Rumus"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form Settings & Tiers */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Dynamic Tier Table */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="font-serif font-bold text-ink text-base">
                  1. Tabel Tier Harga Bertingkat (Volume Pricing)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleAddTier}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/30 bg-primary/5 text-primary text-xs font-medium hover:bg-primary/10 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Tier</span>
              </button>
            </div>

            <p className="text-xs text-ink-muted">
              Toko yang memesan kuantitas lebih besar otomatis mendapatkan level harga per kilogram yang lebih murah.
            </p>

            <div className="space-y-3">
              {tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border flex flex-col sm:flex-row items-start sm:items-center gap-3"
                >
                  <div className="w-full sm:w-1/3">
                    <label className="text-[10px] uppercase font-bold text-ink-subtle">Nama Tier</label>
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) => handleTierChange(idx, "name", e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-lg border border-canvas-border bg-canvas-card focus:outline-none focus:border-primary font-medium"
                    />
                  </div>

                  <div className="w-1/2 sm:w-1/4">
                    <label className="text-[10px] uppercase font-bold text-ink-subtle">Rentang Kg</label>
                    <div className="flex items-center gap-1 mt-1">
                      <input
                        type="number"
                        value={tier.min_kg}
                        onChange={(e) => handleTierChange(idx, "min_kg", Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs text-center rounded-lg border border-canvas-border bg-canvas-card"
                      />
                      <span className="text-xs text-ink-subtle">-</span>
                      <input
                        type="number"
                        placeholder="Max"
                        value={tier.max_kg || ""}
                        onChange={(e) =>
                          handleTierChange(
                            idx,
                            "max_kg",
                            e.target.value ? Number(e.target.value) : null
                          )
                        }
                        className="w-full px-2 py-1.5 text-xs text-center rounded-lg border border-canvas-border bg-canvas-card"
                      />
                    </div>
                  </div>

                  <div className="w-1/2 sm:w-1/3">
                    <label className="text-[10px] uppercase font-bold text-ink-subtle">Harga / Kg (Rp)</label>
                    <input
                      type="number"
                      value={tier.price_per_kg}
                      step={500}
                      onChange={(e) => handleTierChange(idx, "price_per_kg", Number(e.target.value))}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs font-semibold text-primary rounded-lg border border-canvas-border bg-canvas-card"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveTier(idx)}
                    className="p-2 text-shade-40 hover:text-red-600 transition self-end sm:self-center mt-2 sm:mt-0"
                    title="Hapus Tier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Calculation Mode & Rounding */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-primary" />
              <h2 className="font-serif font-bold text-ink text-base">
                2. Logika Perhitungan & Pembulatan Tagihan
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Aggregation Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink flex items-center gap-1">
                  <span>Mode Akumulasi Berat</span>
                  <span title="Jika aktif, kuantitas seluruh aroma digabung untuk menentukan level harga.">
                    <HelpCircle className="w-3.5 h-3.5 text-ink-subtle cursor-help" />
                  </span>
                </label>
                <select
                  value={config.aggregation_mode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      aggregation_mode: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                >
                  <option value="accumulate_all">Akumulasi Seluruh Aroma (Direkomendasikan)</option>
                  <option value="per_item">Dihitung Terpisah per Jenis Aroma</option>
                </select>
                <p className="text-[11px] text-ink-muted">
                  {config.aggregation_mode === "accumulate_all"
                    ? "✓ Mendorong toko beli banyak aroma berbeda agar mencapai batas tier partai besar."
                    : "Setiap aroma harus mencapai batas kiloan sendiri untuk dapat harga murah."}
                </p>
              </div>

              {/* Rounding Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink">Metode Pembulatan Harga</label>
                <select
                  value={config.rounding_mode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      rounding_mode: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                >
                  <option value="floor_1000">Pembulatan ke Bawah / Potong Receh (Floor Rp 1.000)</option>
                  <option value="round_1000">Pembulatan Standar (Round ke Rp 1.000 Terdekat)</option>
                  <option value="unique_code">Tambahan 3 Digit Kode Unik Transfer</option>
                  <option value="none">Tanpa Pembulatan (Nilai Asli)</option>
                </select>
                <p className="text-[11px] text-ink-muted">
                  Membuat tagihan rapi dan memudahkan toko saat melakukan transfer bank.
                </p>
              </div>
            </div>

            {/* Cash Discount & Bonus Volume */}
            <div className="pt-4 border-t border-canvas-border grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Cash Discount */}
              <div className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-primary" />
                    <span>Diskon Pembayaran Tunai</span>
                  </label>
                  <input
                    type="checkbox"
                    checked={config.cash_discount_enabled}
                    onChange={(e) =>
                      setConfig({ ...config, cash_discount_enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>
                {config.cash_discount_enabled && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-ink-muted">Potongan:</span>
                    <input
                      type="number"
                      value={config.cash_discount_percentage}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          cash_discount_percentage: Number(e.target.value),
                        })
                      }
                      className="w-16 px-2 py-1 text-xs text-center rounded-lg border border-canvas-border bg-canvas-card font-bold text-primary"
                    />
                    <span className="text-xs font-semibold text-ink">%</span>
                  </div>
                )}
              </div>

              {/* Bonus Volume Reward */}
              <div className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-primary" />
                    <span>Bonus Kiloan Gratis</span>
                  </label>
                  <input
                    type="checkbox"
                    checked={config.bonus_enabled}
                    onChange={(e) =>
                      setConfig({ ...config, bonus_enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>
                {config.bonus_enabled && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs text-ink-muted">
                    <span>Tiap</span>
                    <input
                      type="number"
                      value={config.bonus_multiplier_kg}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          bonus_multiplier_kg: Number(e.target.value),
                        })
                      }
                      className="w-14 px-1.5 py-1 text-xs text-center rounded-lg border border-canvas-border bg-canvas-card font-bold text-ink"
                    />
                    <span>Kg, Gratis</span>
                    <input
                      type="number"
                      value={config.bonus_reward_kg}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          bonus_reward_kg: Number(e.target.value),
                        })
                      }
                      className="w-12 px-1.5 py-1 text-xs text-center rounded-lg border border-canvas-border bg-canvas-card font-bold text-primary"
                    />
                    <span>Kg</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Benchmark Parameters for Profit Simulation */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              <h2 className="font-serif font-bold text-ink text-base">
                3. Parameter Acuan Simulasi Keuntungan Toko & HPP Pabrik
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink">
                  Harga Acuan Eceran Pasar / Kg (Rp)
                </label>
                <input
                  type="number"
                  value={config.benchmark_retail_price_per_kg}
                  step={1000}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      benchmark_retail_price_per_kg: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary font-medium"
                />
                <p className="text-[11px] text-ink-muted">
                  Digunakan untuk menghitung estimasi keuntungan toko pembeli di halaman katalog.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink">
                  Estimasi HPP Pabrik / Kg (Internal)
                </label>
                <input
                  type="number"
                  value={config.factory_cost_hpp_per_kg}
                  step={1000}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      factory_cost_hpp_per_kg: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary font-medium"
                />
                <p className="text-[11px] text-ink-muted">
                  Digunakan pada panel negosiasi agar admin tidak pernah menyetujui tawaran di bawah modal HPP.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Formula Sandbox Simulator */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-canvas-surface-dark text-on-dark rounded-3xl border border-canvas-border-dark p-6 sm:p-8 space-y-6 sticky top-24 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-canvas-border-dark">
              <div className="flex items-center gap-2 text-primary-on-dark">
                <Calculator className="w-5 h-5" />
                <h3 className="font-serif font-bold text-lg text-white">
                  Simulator Rumus Interaktif
                </h3>
              </div>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-primary/20 text-primary-on-dark font-bold">
                Live Sandbox
              </span>
            </div>

            <p className="text-xs text-shade-40 leading-relaxed">
              Coba simulasikan pesanan kiloan toko lokal di bawah untuk menguji apakah formula di samping menghasilkan kalkulasi yang diinginkan.
            </p>

            {/* Sandbox Inputs */}
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-shade-30 block mb-1">Dupa Cendana Bali 28cm (Kg)</label>
                <input
                  type="number"
                  value={simQtyAroma1}
                  onChange={(e) => setSimQtyAroma1(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-canvas-night border border-canvas-border-dark text-white font-medium focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-shade-30 block mb-1">Dupa Gaharu Majegau 32cm (Kg)</label>
                <input
                  type="number"
                  value={simQtyAroma2}
                  onChange={(e) => setSimQtyAroma2(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-canvas-night border border-canvas-border-dark text-white font-medium focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-shade-30 block mb-1">Kabupaten Tujuan</label>
                  <select
                    value={simRegency}
                    onChange={(e) => setSimRegency(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-canvas-night border border-canvas-border-dark text-white text-xs"
                  >
                    <option value="Denpasar">Denpasar</option>
                    <option value="Badung">Badung</option>
                    <option value="Gianyar">Gianyar</option>
                    <option value="Tabanan">Tabanan</option>
                    <option value="Buleleng">Buleleng</option>
                    <option value="Karangasem">Karangasem</option>
                    <option value="Klungkung">Klungkung</option>
                    <option value="Bangli">Bangli</option>
                    <option value="Jembrana">Jembrana</option>
                  </select>
                </div>

                <div>
                  <label className="text-shade-30 block mb-1">Metode Bayar</label>
                  <select
                    value={simIsCash ? "cash" : "tempo"}
                    onChange={(e) => setSimIsCash(e.target.value === "cash")}
                    className="w-full px-2.5 py-2 rounded-xl bg-canvas-night border border-canvas-border-dark text-white text-xs"
                  >
                    <option value="cash">Tunai / Transfer Langsung</option>
                    <option value="tempo">Tempo / Kredit Toko</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={runSimulation}
                disabled={isSimulating}
                className="w-full py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-pressed transition shadow-xs flex items-center justify-center gap-2 mt-2"
              >
                <span>{isSimulating ? "Menghitung..." : "Jalankan Simulasi Rumus"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Simulation Results Breakdown */}
            {simResult && (
              <div className="pt-4 border-t border-canvas-border-dark space-y-3.5 text-xs animate-in fade-in duration-200">
                <div className="flex justify-between items-center text-shade-30">
                  <span>Total Volume Dipesan:</span>
                  <span className="font-bold text-white text-sm">{simResult.total_weight_kg} Kg</span>
                </div>

                <div className="flex justify-between items-center text-shade-30">
                  <span>Tier yang Aktif:</span>
                  <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary-on-dark font-semibold">
                    {simResult.active_tier?.name || "-"}
                  </span>
                </div>

                <div className="flex justify-between items-center text-shade-30">
                  <span>Harga per Kilogram:</span>
                  <span className="font-bold text-white">
                    {formatRupiah(simResult.active_tier?.price_per_kg || 0)} / kg
                  </span>
                </div>

                {simResult.cash_discount_amount > 0 && (
                  <div className="flex justify-between items-center text-emerald-400">
                    <span>Diskon Tunai ({config.cash_discount_percentage}%):</span>
                    <span>-{formatRupiah(simResult.cash_discount_amount)}</span>
                  </div>
                )}

                {simResult.bonus_kg > 0 && (
                  <div className="flex justify-between items-center text-amber-300">
                    <span>Bonus Kiloan Tester:</span>
                    <span>+{simResult.bonus_kg} Kg Gratis</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-shade-30">
                  <span>Ongkos Kirim ({simResult.shipping_zone?.regency_name}):</span>
                  <span className={simResult.is_free_shipping ? "text-emerald-400 font-bold" : "text-white"}>
                    {simResult.is_free_shipping ? "GRATIS ONGKIR (Promo Volume)" : formatRupiah(simResult.shipping_cost)}
                  </span>
                </div>

                {simResult.rounding_adjustment > 0 && (
                  <div className="flex justify-between items-center text-shade-40 text-[11px]">
                    <span>Diskon Pembulatan:</span>
                    <span>-{formatRupiah(simResult.rounding_adjustment)}</span>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-canvas-night border border-canvas-border-dark flex justify-between items-center">
                  <span className="font-bold text-white text-sm">Grand Total Tagihan:</span>
                  <span className="font-serif font-bold text-primary-on-dark text-lg">
                    {formatRupiah(simResult.grand_total)}
                  </span>
                </div>

                {/* Profit Toko Preview */}
                <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/40 space-y-1 text-[11px]">
                  <div className="flex justify-between text-emerald-300 font-bold">
                    <span>Potensi Profit Bersih Toko:</span>
                    <span>{formatRupiah(simResult.estimated_shop_profit)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-400/80">
                    <span>Margin Keuntungan Toko:</span>
                    <span>{simResult.estimated_shop_margin_percentage}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
