"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Address } from "@prisma/client";
import { setPrimaryAddress, deleteCustomerAddress } from "@/lib/actions/customer";
import { useToast } from "@/components/ui/Toast";
import { Plus, Edit2, Trash2, CheckCircle2, MapPin } from "lucide-react";

interface AddressesClientProps {
  initialAddresses: Address[];
}

export function AddressesClient({ initialAddresses }: AddressesClientProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();
  const [addresses, setAddresses] = useState(initialAddresses);

  const handleSetPrimary = async (id: string) => {
    startTransition(async () => {
      const res = await setPrimaryAddress(id);
      if (res.success) {
        success("Alamat utama berhasil diperbarui!");
        setAddresses((prev) =>
          prev.map((a) => ({ ...a, is_primary: a.id === id }))
        );
      } else {
        error(res.error || "Gagal mengatur alamat utama.");
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus alamat ini?")) return;

    startTransition(async () => {
      const res = await deleteCustomerAddress(id);
      if (res.success) {
        success("Alamat berhasil dihapus.");
        setAddresses((prev) => prev.filter((a) => a.id !== id));
      } else {
        error(res.error || "Gagal menghapus alamat.");
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-serif font-semibold text-ink">Buku Alamat Pengiriman</h2>
          <p className="text-xs text-ink-subtle">
            Simpan alamat rumah atau kantor agar pemesanan dupa semakin praktis.
          </p>
        </div>
        <Link
          href="/account/addresses/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Alamat Baru</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {addresses.map((item) => (
          <div
            key={item.id}
            className="bg-white p-5 rounded-3xl border border-canvas-border shadow-xs flex flex-col justify-between space-y-4 relative"
          >
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-xs text-primary px-2.5 py-0.5 rounded-full bg-canvas-cream border border-canvas-border">
                  {item.label}
                </span>
                {item.is_primary && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sage bg-sage-soft px-2 py-0.5 rounded-full border border-sage-10">
                    <CheckCircle2 className="w-3 h-3" /> Alamat Utama
                  </span>
                )}
              </div>

              <div className="font-medium text-ink text-sm pt-1">
                {item.recipient_name}
              </div>
              <div className="text-ink-subtle">{item.recipient_phone}</div>
              <div className="text-ink-muted leading-relaxed">{item.address_line}</div>
              <div className="text-ink-muted font-medium">
                {item.city}, {item.province} {item.postal_code || ""}
              </div>
              {item.notes && (
                <div className="text-[11px] text-ink-subtle italic bg-canvas-cream/50 p-2 rounded-xl">
                  Catatan: {item.notes}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-canvas-border text-xs">
              {!item.is_primary ? (
                <button
                  type="button"
                  onClick={() => handleSetPrimary(item.id)}
                  disabled={isPending}
                  className="text-primary hover:underline font-medium text-xs"
                >
                  Jadikan Alamat Utama
                </button>
              ) : (
                <span className="text-[11px] text-ink-subtle">Dipakai sebagai default</span>
              )}

              <div className="flex items-center gap-1.5">
                <Link
                  href={`/account/addresses/${item.id}/edit`}
                  className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-muted hover:text-ink transition"
                  title="Edit Alamat"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  disabled={isPending}
                  className="p-1.5 rounded-lg border border-canvas-border hover:bg-red-50 text-ink-muted hover:text-red-600 transition"
                  title="Hapus Alamat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {addresses.length === 0 && (
          <div className="sm:col-span-2 bg-white p-12 rounded-3xl border border-canvas-border text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-canvas-cream flex items-center justify-center text-primary mx-auto">
              <MapPin className="w-6 h-6" />
            </div>
            <p className="text-xs text-ink-muted">
              Anda belum memiliki alamat tersimpan.
            </p>
            <Link
              href="/account/addresses/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Alamat Sekarang</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
