"use client";

import React, { useState, useTransition } from "react";
import {
  Save,
  Store,
  Phone,
  Clock,
  ShieldAlert,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  MapPin,
} from "lucide-react";
import { updateAllSettings, triggerAutoCancelPendingOrders } from "@/lib/actions/settings";
import { useToast } from "@/components/ui/Toast";

interface SettingsClientProps {
  initialSettings: Record<string, string>;
}

export function SettingsClient({ initialSettings }: SettingsClientProps) {
  const { success, error, info } = useToast();
  const [isSaving, startSaveTransition] = useTransition();
  const [isTestingCancel, startCancelTransition] = useTransition();

  const [formData, setFormData] = useState({
    store_name: initialSettings["store_name"] || "Bali Bagus Dupa Harum",
    whatsapp_number: initialSettings["whatsapp_number"] || "6281234567890",
    store_address: initialSettings["store_address"] || "Denpasar, Bali",
    pending_followup_hours: initialSettings["pending_followup_hours"] || "24",
    pending_autocancel_enabled:
      initialSettings["pending_autocancel_enabled"] === "true",
    pending_autocancel_hours: initialSettings["pending_autocancel_hours"] || "72",
    default_low_stock_threshold:
      initialSettings["default_low_stock_threshold"] || "5",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startSaveTransition(async () => {
      const res = await updateAllSettings({
        store_name: formData.store_name,
        whatsapp_number: formData.whatsapp_number,
        store_address: formData.store_address,
        pending_followup_hours: parseInt(formData.pending_followup_hours, 10),
        pending_autocancel_enabled: formData.pending_autocancel_enabled,
        pending_autocancel_hours: parseInt(formData.pending_autocancel_hours, 10),
        default_low_stock_threshold: parseInt(formData.default_low_stock_threshold, 10),
      });

      if (res.success) {
        success("Pengaturan toko berhasil diperbarui!");
      } else {
        error(res.error || "Gagal memperbarui pengaturan.");
      }
    });
  };

  const handleTestAutoCancel = () => {
    if (
      !window.confirm(
        `Jalankan pemeriksaan auto-cancel sekarang? Semua pesanan pending yang berumur lebih dari ${formData.pending_autocancel_hours} jam akan dibatalkan.`
      )
    ) {
      return;
    }

    startCancelTransition(async () => {
      const res = await triggerAutoCancelPendingOrders();
      if (res.success) {
        if (res.cancelled_count && res.cancelled_count > 0) {
          success(
            `Berhasil membatalkan ${res.cancelled_count} pesanan pending kadaluarsa (${res.cancelled_orders?.join(
              ", "
            )}). Stok produk telah dipastikan aman.`
          );
        } else {
          info("Tidak ada pesanan pending yang melewati batas waktu auto-cancel.");
        }
      } else {
        error(res.error || "Gagal memproses auto-cancel.");
      }
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-4xl">
      {/* 1. Informasi Umum Toko */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-canvas-border pb-4">
          <div className="w-9 h-9 rounded-xl bg-canvas-cream text-primary flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-base text-ink">Informasi Umum Toko</h2>
            <p className="text-xs text-ink-subtle">
              Identitas usaha yang ditampilkan pada katalog publik dan pesan WhatsApp.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink">
              Nama Toko / Usaha <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="store_name"
              value={formData.store_name}
              onChange={handleChange}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Contoh: Bali Bagus Dupa Harum"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink">
              Nomor WhatsApp Toko <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                name="whatsapp_number"
                value={formData.whatsapp_number}
                onChange={handleChange}
                required
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-canvas-border text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="6281234567890"
              />
              <Phone className="w-4 h-4 text-ink-subtle absolute left-3 top-3" />
            </div>
            <p className="text-[11px] text-ink-subtle">
              Gunakan format internasional tanpa spasi atau strip (contoh: 6281234567890).
            </p>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-xs font-semibold text-ink">
              Alamat Toko / Workshop
            </label>
            <div className="relative">
              <input
                type="text"
                name="store_address"
                value={formData.store_address}
                onChange={handleChange}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Jl. Gatot Subroto, Denpasar, Bali"
              />
              <MapPin className="w-4 h-4 text-ink-subtle absolute left-3 top-3" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Otomatisasi Pesanan Pending */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-canvas-border pb-4">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-base text-ink">
              Otomatisasi & Follow-up Pesanan Pending
            </h2>
            <p className="text-xs text-ink-subtle">
              Atur batas waktu pengingat dan pembatalan otomatis pesanan yang belum dibayar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink">
              Waktu Peringatan Follow-up (Jam)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                name="pending_followup_hours"
                value={formData.pending_followup_hours}
                onChange={handleChange}
                min={1}
                max={168}
                required
                className="w-32 px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="text-xs text-ink-muted">Jam setelah pesanan dibuat</span>
            </div>
            <p className="text-[11px] text-ink-subtle">
              Pesanan pending yang melebihi durasi ini akan ditandai di dashboard admin untuk segera di-WA.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 pt-1">
              <input
                type="checkbox"
                id="pending_autocancel_enabled"
                name="pending_autocancel_enabled"
                checked={formData.pending_autocancel_enabled}
                onChange={handleChange}
                className="w-4 h-4 rounded text-primary focus:ring-primary border-canvas-border"
              />
              <label
                htmlFor="pending_autocancel_enabled"
                className="text-xs font-semibold text-ink cursor-pointer select-none"
              >
                Aktifkan Fitur Auto-Cancel Pesanan Pending
              </label>
            </div>

            {formData.pending_autocancel_enabled && (
              <div className="space-y-1.5 pl-7 border-l-2 border-primary/20">
                <label className="block text-xs font-semibold text-ink">
                  Batas Waktu Auto-Cancel (Jam)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    name="pending_autocancel_hours"
                    value={formData.pending_autocancel_hours}
                    onChange={handleChange}
                    min={1}
                    max={720}
                    required
                    className="w-32 px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="text-xs text-ink-muted">Jam</span>
                </div>
                <p className="text-[11px] text-ink-subtle">
                  Default 72 jam (3 hari). Pesanan pending yang belum dibayar akan otomatis dibatalkan.
                </p>
              </div>
            )}
          </div>
        </div>

        {formData.pending_autocancel_enabled && (
          <div className="pt-2 flex items-center justify-between p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <div className="text-xs text-amber-900">
                <span className="font-semibold">Uji Coba Manual:</span> Periksa dan batalkan pesanan pending kadaluarsa (&gt; {formData.pending_autocancel_hours} jam) sekarang juga.
              </div>
            </div>
            <button
              type="button"
              onClick={handleTestAutoCancel}
              disabled={isTestingCancel}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 transition shadow-xs disabled:opacity-50 flex-shrink-0"
            >
              {isTestingCancel ? "Memproses..." : "Jalankan Sekarang"}
            </button>
          </div>
        )}
      </div>

      {/* 3. Pengaturan Batas Minimum Inventaris */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-canvas-border pb-4">
          <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-base text-ink">
              Batas Minimum Stok (Low Stock Alert)
            </h2>
            <p className="text-xs text-ink-subtle">
              Menentukan batas jumlah stok varian dupa untuk memicu peringatan di dashboard.
            </p>
          </div>
        </div>

        <div className="space-y-1.5 max-w-sm">
          <label className="block text-xs font-semibold text-ink">
            Ambang Batas Minimum Default (Pcs)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              name="default_low_stock_threshold"
              value={formData.default_low_stock_threshold}
              onChange={handleChange}
              min={0}
              max={1000}
              required
              className="w-32 px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-xs text-ink-muted">Pcs per varian</span>
          </div>
          <p className="text-[11px] text-ink-subtle">
            Bila stok varian dupa menyentuh atau berada di bawah nilai ini, sistem akan menampilkan badge merah "Stok Menipis".
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "Menyimpan Pengaturan..." : "Simpan Seluruh Pengaturan"}</span>
        </button>
      </div>
    </form>
  );
}
