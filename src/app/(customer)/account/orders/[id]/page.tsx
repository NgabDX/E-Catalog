import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerOrderDetail } from "@/lib/actions/order";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { formatRupiah } from "@/lib/utils";
import { AddressSnapshotData } from "@/types/fase2";
import { ArrowLeft, RotateCcw, MapPin, Package, Calendar } from "lucide-react";

interface OrderDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata = {
  title: "Detail Pesanan - Bali Bagus",
};

export default async function CustomerOrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const order = await getCustomerOrderDetail(id);

  if (!order) {
    notFound();
  }

  const address = order.address_snapshot as unknown as AddressSnapshotData;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>

        {order.status !== "cancelled" && (
          <Link
            href={`/account/orders/${order.id}/reorder`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-pill bg-[#25D366] text-white text-xs font-semibold hover:bg-[#20bd5a] transition shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Pesan Ulang Pesanan Ini</span>
          </Link>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        {/* Header Info */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-canvas-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xl font-bold text-ink">
                {order.order_number}
              </span>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-ink-subtle mt-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Dipesan pada{" "}
                {new Date(order.created_at).toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Daftar Item Snapshot */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
            <Package className="w-4 h-4 text-primary" />
            <span>Rincian Produk yang Dipesan</span>
          </h3>

          <div className="border border-canvas-border rounded-2xl overflow-hidden divide-y divide-canvas-border">
            {order.items.map((it) => (
              <div
                key={it.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-ink text-sm">
                    {it.product_name_snapshot}
                  </div>
                  <div className="text-ink-subtle">
                    Varian: {it.variant_name_snapshot} {it.sku_snapshot ? `(${it.sku_snapshot})` : ""}
                  </div>
                  <div className="text-ink-muted mt-0.5">
                    {formatRupiah(it.price_snapshot)} x {it.quantity} buah
                  </div>
                </div>
                <div className="text-right font-semibold text-primary sm:text-sm">
                  {formatRupiah(it.line_total)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Snapshot Alamat Pengiriman */}
        {address && (
          <div className="p-4 rounded-2xl bg-canvas-cream/50 border border-canvas-border space-y-2 text-xs">
            <h3 className="font-semibold text-ink flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span>Alamat Pengiriman (Snapshot Transaksi)</span>
            </h3>
            <div className="text-ink-muted leading-relaxed">
              <div className="font-medium text-ink">
                {address.recipient_name} ({address.label}) &bull; {address.recipient_phone}
              </div>
              <div>{address.address_line}</div>
              <div>
                {address.city}, {address.province} {address.postal_code || ""}
              </div>
              {address.notes && <div className="italic text-ink-subtle mt-0.5">Catatan Alamat: {address.notes}</div>}
            </div>
          </div>
        )}

        {/* Informasi Pengiriman (Jika Sudah Dikirim) */}
        {(order.courier || order.tracking_number) && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 space-y-1.5 text-xs">
            <h4 className="font-semibold flex items-center gap-1.5">
              <span>Informasi Ekspedisi Pengiriman:</span>
            </h4>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {order.courier && (
                <div>
                  Ekspedisi: <strong className="font-medium">{order.courier}</strong>
                </div>
              )}
              {order.tracking_number && (
                <div>
                  No. Resi:{" "}
                  <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-sky-300">
                    {order.tracking_number}
                  </strong>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Informasi Pembatalan (Jika Dibatalkan) */}
        {order.status === "cancelled" && order.cancellation_reason && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-1 text-xs">
            <h4 className="font-semibold text-red-700">Alasan Pembatalan:</h4>
            <p className="text-red-800">{order.cancellation_reason}</p>
          </div>
        )}

        {/* Catatan Pelanggan */}
        {order.customer_note && (
          <div className="p-4 rounded-2xl bg-canvas-card border border-canvas-border space-y-1 text-xs">
            <h4 className="font-semibold text-ink">Catatan Khusus Pesanan:</h4>
            <p className="text-ink-muted whitespace-pre-wrap">{order.customer_note}</p>
          </div>
        )}

        {/* Rincian Pembayaran */}
        <div className="space-y-2 pt-4 border-t border-canvas-border text-xs">
          <div className="flex justify-between text-ink-muted">
            <span>Subtotal Produk</span>
            <span>{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-muted">
            <span>Ongkos Kirim</span>
            <span>{formatRupiah(order.shipping_cost)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Potongan Harga</span>
              <span>-{formatRupiah(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-ink pt-2 border-t border-canvas-border">
            <span>Total Pembayaran</span>
            <span className="text-primary">{formatRupiah(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
