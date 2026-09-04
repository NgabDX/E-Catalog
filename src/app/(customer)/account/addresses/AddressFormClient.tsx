"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCustomerAddress, updateCustomerAddress } from "@/lib/actions/customer";
import { useToast } from "@/components/ui/Toast";
import { Address } from "@prisma/client";

interface AddressFormClientProps {
  initialData?: Address | null;
}

export function AddressFormClient({ initialData }: AddressFormClientProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [label, setLabel] = useState(initialData?.label || "Rumah");
  const [recipientName, setRecipientName] = useState(initialData?.recipient_name || "");
  const [recipientPhone, setRecipientPhone] = useState(initialData?.recipient_phone || "");
  const [addressLine, setAddressLine] = useState(initialData?.address_line || "");
  const [city, setCity] = useState(initialData?.city || "");
  const [province, setProvince] = useState(initialData?.province || "");
  const [postalCode, setPostalCode] = useState(initialData?.postal_code || "");
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [isPrimary, setIsPrimary] = useState(initialData?.is_primary ?? false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const payload = {
        label,
        recipient_name: recipientName,
        recipient_phone: recipientPhone,
        address_line: addressLine,
        city,
        province,
        postal_code: postalCode || null,
        notes: notes || null,
        is_primary: isPrimary,
      };

      if (initialData) {
        const res = await updateCustomerAddress(initialData.id, payload);
        if (res.success) {
          success("Alamat berhasil diperbarui!");
          router.push("/account/addresses");
          router.refresh();
        } else {
          error(res.error || "Gagal memperbarui alamat.");
        }
      } else {
        const res = await createCustomerAddress(payload);
        if (res.success) {
          success("Alamat baru berhasil ditambahkan!");
          router.push("/account/addresses");
          router.refresh();
        } else {
          error(res.error || "Gagal menambahkan alamat.");
        }
      }
    });
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6 max-w-2xl">
      <div>
        <h2 className="text-lg font-serif font-semibold text-ink">
          {initialData ? "Edit Alamat Pengiriman" : "Tambah Alamat Pengiriman Baru"}
        </h2>
        <p className="text-xs text-ink-subtle">
          Lengkapi data penerima untuk memudahkan pengiriman pesanan dupa Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Label Alamat *
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: Rumah, Kantor, Toko"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Nama Penerima *
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Nama penerima paket"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Nomor Telepon / WhatsApp Penerima *
            </label>
            <input
              type="tel"
              required
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Alamat Lengkap (Jalan, No. Rumah, RT/RW, Patokan) *
            </label>
            <textarea
              rows={3}
              required
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Jl. Gatot Subroto No. 45, Banjar Lumintang..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Kota / Kabupaten *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Denpasar"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Provinsi *
            </label>
            <input
              type="text"
              required
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              placeholder="Bali"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Kode Pos (Opsional)
            </label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="80231"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Catatan untuk Kurir (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Titipkan di pos satpam bila rumah kosong"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="w-4 h-4 text-primary rounded"
            />
            <span>Atur sebagai Alamat Pengiriman Utama</span>
          </label>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-canvas-border">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-5 py-2 rounded-xl border border-canvas-border text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition disabled:opacity-60 shadow-xs"
          >
            {isPending ? "Menyimpan..." : "Simpan Alamat"}
          </button>
        </div>
      </form>
    </div>
  );
}
