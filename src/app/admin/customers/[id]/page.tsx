import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/actions/auth";
import { getAdminCustomerDetail } from "@/lib/actions/order";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { formatRupiah } from "@/lib/utils";
import { ArrowLeft, User, Phone, Mail, MapPin, Package, Plus } from "lucide-react";

interface CustomerDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminCustomerDetailPage({ params }: CustomerDetailPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const customer = await getAdminCustomerDetail(id);

  if (!customer) {
    notFound();
  }

  return (
    <div>
      <AdminHeader
        title={`Pelanggan: ${customer.full_name}`}
        description="Detail profil, buku alamat, dan riwayat pesanan pelanggan."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-8 max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Pelanggan</span>
          </Link>

          <Link
            href={`/admin/orders/new?customerId=${customer.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Pesanan untuk Pelanggan Ini</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card Profil */}
          <div className="bg-white p-6 rounded-3xl border border-canvas-border shadow-xs space-y-4">
            <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <span>Data Pelanggan</span>
            </h3>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-ink-subtle block">Nama Lengkap:</span>
                <span className="font-medium text-ink text-sm">{customer.full_name}</span>
              </div>
              <div>
                <span className="text-ink-subtle block">Email:</span>
                <span className="font-medium text-ink">{customer.email}</span>
              </div>
              <div>
                <span className="text-ink-subtle block">WhatsApp:</span>
                <span className="font-mono text-ink font-medium">{customer.whatsapp_number || "-"}</span>
              </div>
              <div>
                <span className="text-ink-subtle block">Terdaftar:</span>
                <span className="text-ink">
                  {new Date(customer.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Card Alamat */}
          <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-canvas-border shadow-xs space-y-4">
            <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              <span>Buku Alamat Aktif ({customer.addresses.length})</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {customer.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-3.5 rounded-2xl bg-canvas-cream/40 border border-canvas-border space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-primary">{addr.label}</span>
                    {addr.is_primary && (
                      <span className="text-[10px] bg-sage-soft text-sage px-2 py-0.5 rounded-full border border-sage-10">
                        Utama
                      </span>
                    )}
                  </div>
                  <div className="font-medium text-ink">{addr.recipient_name} ({addr.recipient_phone})</div>
                  <div className="text-ink-muted line-clamp-2">{addr.address_line}</div>
                  <div className="text-ink-subtle">{addr.city}, {addr.province}</div>
                </div>
              ))}
              {customer.addresses.length === 0 && (
                <div className="sm:col-span-2 py-4 text-center text-xs text-ink-subtle">
                  Pelanggan belum menambahkan alamat pengiriman.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Riwayat Pesanan Pelanggan */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-canvas-border pb-3">
            <h3 className="font-serif font-semibold text-base text-ink flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              <span>Riwayat Transaksi Pesanan</span>
            </h3>
            <span className="text-xs text-ink-subtle">
              Total {customer.orders.length} pesanan
            </span>
          </div>

          <div className="divide-y divide-canvas-border">
            {customer.orders.map((ord) => (
              <div
                key={ord.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-mono font-bold text-sm text-ink flex items-center gap-2">
                    <span>{ord.order_number}</span>
                    <OrderStatusBadge status={ord.status} />
                  </div>
                  <div className="text-ink-subtle mt-0.5">
                    {new Date(ord.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    &bull; {ord.items.length} item dupa
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <span className="text-[10px] text-ink-subtle block">Total:</span>
                    <span className="font-semibold text-primary sm:text-sm">
                      {formatRupiah(ord.total)}
                    </span>
                  </div>
                  <Link
                    href={`/admin/orders/${ord.id}`}
                    className="px-4 py-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink font-medium text-xs transition"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            ))}

            {customer.orders.length === 0 && (
              <div className="py-8 text-center text-xs text-ink-subtle">
                Belum ada pesanan yang dicatat untuk pelanggan ini.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
