"use client";

import React, { useState } from "react";
import { BaliShippingZoneItem } from "@/types/wholesale";
import { saveBaliShippingZones } from "@/lib/actions/wholesale";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { Truck, Save, MapPin, ShieldCheck } from "lucide-react";

interface Props {
  initialZones: BaliShippingZoneItem[];
}

export function BaliLogisticsClient({ initialZones }: Props) {
  const { showToast } = useToast();
  const [zones, setZones] = useState<BaliShippingZoneItem[]>(initialZones);
  const [isSaving, setIsSaving] = useState(false);

  const handleZoneChange = (index: number, field: keyof BaliShippingZoneItem, value: any) => {
    const updated = [...zones];
    updated[index] = { ...updated[index], [field]: value };
    setZones(updated);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await saveBaliShippingZones(zones);
      if (!res.success) throw new Error(res.error);
      showToast("Tarif & zonasi pengiriman 9 kabupaten di Bali berhasil disimpan!", "success");
    } catch (err: any) {
      showToast(err?.message || "Gagal menyimpan logistik.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-canvas-border">
        <div>
          <h1 className="text-2xl font-serif font-bold text-ink">
            Pengaturan Logistik & Pengiriman Khusus Bali
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Atur ongkos kirim kargo, batas minimum gratis ongkir pabrik, dan estimasi waktu kirim ke 9 kabupaten/kota di Pulau Bali.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "Menyimpan..." : "Simpan Tarif Logistik"}</span>
        </button>
      </div>

      {/* 9 Bali Regencies Table */}
      <div className="bg-canvas-card rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="p-5 border-b border-canvas-border bg-canvas-light flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            <h2 className="font-serif font-bold text-ink text-sm">
              Tabel Zonasi 9 Kabupaten / Kota di Bali
            </h2>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Cakupan 100% Pulau Bali
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-light text-ink-subtle uppercase text-[10px] font-bold tracking-wider border-b border-canvas-border">
              <tr>
                <th className="px-6 py-3.5">Kabupaten / Kota</th>
                <th className="px-6 py-3.5">Kode Zona</th>
                <th className="px-6 py-3.5">Tarif Dasar Kirim (Rp)</th>
                <th className="px-6 py-3.5">Min. Kilo Gratis Ongkir</th>
                <th className="px-6 py-3.5">Estimasi Waktu Sampai</th>
                <th className="px-6 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {zones.map((zone, idx) => (
                <tr key={zone.regency_name} className="hover:bg-canvas-light/50 transition">
                  {/* Regency Name */}
                  <td className="px-6 py-4 font-bold text-ink flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span>{zone.regency_name}</span>
                  </td>

                  {/* Zone Code */}
                  <td className="px-6 py-4">
                    <input
                      type="text"
                      value={zone.zone_code}
                      onChange={(e) => handleZoneChange(idx, "zone_code", e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg border border-canvas-border bg-canvas-card font-mono text-xs font-semibold text-center"
                    />
                  </td>

                  {/* Base Shipping Rate */}
                  <td className="px-6 py-4">
                    <input
                      type="number"
                      step={5000}
                      value={zone.base_shipping_rate}
                      onChange={(e) => handleZoneChange(idx, "base_shipping_rate", Number(e.target.value))}
                      className="w-28 px-2.5 py-1 text-xs font-semibold text-primary rounded-lg border border-canvas-border bg-canvas-card"
                    />
                  </td>

                  {/* Free Shipping Min Kg */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={zone.free_shipping_min_kg}
                        onChange={(e) => handleZoneChange(idx, "free_shipping_min_kg", Number(e.target.value))}
                        className="w-16 px-2 py-1 text-xs font-bold text-emerald-700 text-center rounded-lg border border-canvas-border bg-canvas-card"
                      />
                      <span className="text-xs text-ink-muted">Kg</span>
                    </div>
                  </td>

                  {/* Estimated Delivery Days */}
                  <td className="px-6 py-4">
                    <input
                      type="text"
                      value={zone.estimated_delivery_days}
                      onChange={(e) => handleZoneChange(idx, "estimated_delivery_days", e.target.value)}
                      className="w-44 px-2.5 py-1 text-xs rounded-lg border border-canvas-border bg-canvas-card text-ink-muted"
                    />
                  </td>

                  {/* Active Toggle */}
                  <td className="px-6 py-4 text-center">
                    <input
                      type="checkbox"
                      checked={zone.is_active}
                      onChange={(e) => handleZoneChange(idx, "is_active", e.target.checked)}
                      className="w-4 h-4 accent-primary rounded cursor-pointer"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
