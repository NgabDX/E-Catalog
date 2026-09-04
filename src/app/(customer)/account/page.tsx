import React from "react";
import Link from "next/link";
import { getCustomerProfile } from "@/lib/actions/customer";
import { formatRupiah } from "@/lib/utils";
import { User, MapPin, Package, Clock, ArrowRight, Plus } from "lucide-react";

export const metadata = {
  title: "Dashboard Akun Saya - Bali Bagus",
};

export default async function AccountPage() {
  const profile = await getCustomerProfile();
  if (!profile) return null;

  const primaryAddress = profile.addresses.find((a) => a.is_primary) || profile.addresses[0];

  return (
    <div className="space-y-6">
      {/* Header Sambutan */}
      <div className="bg-canvas-cream p-6 sm:p-8 rounded-3xl border border-canvas-border space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">
          Selamat Datang Kembali
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-ink font-medium">
          {profile.full_name}
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted">
          Kelola alamat pengiriman untuk kemudahan pemesanan dupa dan lakukan pesan ulang dengan cepat.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Ringkasan Profil */}
        <div className="bg-white p-6 rounded-3xl border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-serif font-semibold text-ink">Informasi Akun</h3>
            </div>
            <Link
              href="/account/profile"
              className="text-xs text-primary font-medium hover:underline"
            >
              Ubah Profil
            </Link>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <span className="text-ink-subtle block">Nama Lengkap:</span>
              <span className="font-medium text-ink">{profile.full_name}</span>
            </div>
            <div>
              <span className="text-ink-subtle block">Email:</span>
              <span className="font-medium text-ink">{profile.email}</span>
            </div>
            <div>
              <span className="text-ink-subtle block">Nomor WhatsApp:</span>
              <span className="font-medium text-ink">{profile.whatsapp_number || "-"}</span>
            </div>
          </div>
        </div>

        {/* Alamat Utama */}
        <div className="bg-white p-6 rounded-3xl border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-serif font-semibold text-ink">Alamat Utama</h3>
            </div>
            <Link
              href="/account/addresses"
              className="text-xs text-primary font-medium hover:underline"
            >
              Kelola Alamat
            </Link>
          </div>

          {primaryAddress ? (
            <div className="space-y-1 text-xs text-ink-muted">
              <div className="font-semibold text-ink">
                {primaryAddress.recipient_name} ({primaryAddress.label})
              </div>
              <div>{primaryAddress.recipient_phone}</div>
              <div className="line-clamp-2">{primaryAddress.address_line}</div>
              <div>
                {primaryAddress.city}, {primaryAddress.province} {primaryAddress.postal_code}
              </div>
            </div>
          ) : (
            <div className="py-4 text-center space-y-2">
              <p className="text-xs text-ink-subtle">Belum ada alamat tersimpan</p>
              <Link
                href="/account/addresses/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-canvas-surface text-xs font-medium text-ink hover:bg-shade-30 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Alamat</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Ringkasan Pesanan Terakhir */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            <h3 className="text-base font-serif font-semibold text-ink">
              Pesanan Terakhir
            </h3>
          </div>
          <Link
            href="/account/orders"
            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
          >
            Semua Pesanan <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {profile.orders.length > 0 ? (
          <div className="space-y-3">
            {profile.orders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 rounded-2xl bg-canvas-cream/40 border border-canvas-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-mono font-semibold text-ink text-sm">
                    {ord.order_number}
                  </div>
                  <div className="text-ink-subtle mt-0.5">
                    {new Date(ord.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    &bull; {ord.items.length} jenis dupa
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <span className="text-[10px] text-ink-subtle block">Total:</span>
                    <span className="font-semibold text-primary">
                      {formatRupiah(ord.total)}
                    </span>
                  </div>
                  <Link
                    href={`/account/orders/${ord.id}`}
                    className="px-4 py-2 rounded-full border border-canvas-border bg-white text-ink font-medium hover:bg-canvas-cream transition text-xs"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 space-y-3">
            <p className="text-xs text-ink-subtle">
              Belum ada riwayat pesanan tercatat di akun ini.
            </p>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
            >
              Lihat Katalog Dupa
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
