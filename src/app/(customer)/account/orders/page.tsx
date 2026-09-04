import React from "react";
import Link from "next/link";
import { getCustomerOrders } from "@/lib/actions/order";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { formatRupiah } from "@/lib/utils";
import { Package, ArrowRight, RotateCcw } from "lucide-react";

export const metadata = {
  title: "Riwayat Pesanan Saya - Bali Bagus",
};

export default async function CustomerOrdersPage() {
  const orders = await getCustomerOrders();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-serif font-semibold text-ink">Riwayat Pesanan</h2>
        <p className="text-xs text-ink-subtle">
          Daftar seluruh transaksi pemesanan dupa Anda. Anda dapat memesan ulang item dari pesanan sebelumnya.
        </p>
      </div>

      <div className="space-y-4">
        {orders.map((ord) => (
          <div
            key={ord.id}
            className="bg-white p-5 rounded-3xl border border-canvas-border shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-canvas-border pb-3">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-sm text-ink">
                  {ord.order_number}
                </span>
                <span className="text-xs text-ink-subtle">
                  {new Date(ord.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <OrderStatusBadge status={ord.status} />
            </div>

            {/* Item snapshots */}
            <div className="space-y-2">
              {ord.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between text-xs">
                  <div className="text-ink">
                    <span className="font-medium">{it.product_name_snapshot}</span>
                    <span className="text-ink-subtle ml-1">
                      ({it.variant_name_snapshot}) x{it.quantity}
                    </span>
                  </div>
                  <span className="font-medium text-ink-muted">
                    {formatRupiah(it.line_total)}
                  </span>
                </div>
              ))}
            </div>

            {/* Total & Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-canvas-border">
              <div>
                <span className="text-[11px] text-ink-subtle block">Total Pesanan:</span>
                <span className="text-base font-semibold text-primary">
                  {formatRupiah(ord.total)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {ord.status !== "cancelled" && (
                  <Link
                    href={`/account/orders/${ord.id}/reorder`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-pill bg-[#25D366] text-white text-xs font-semibold hover:bg-[#20bd5a] transition shadow-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Pesan Lagi</span>
                  </Link>
                )}

                <Link
                  href={`/account/orders/${ord.id}`}
                  className="px-4 py-2 rounded-pill border border-canvas-border bg-white text-ink text-xs font-medium hover:bg-canvas-cream transition"
                >
                  Lihat Detail
                </Link>
              </div>
            </div>
          </div>
        ))}

        {orders.length === 0 && (
          <div className="bg-white p-12 rounded-3xl border border-canvas-border text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-canvas-cream flex items-center justify-center text-primary mx-auto">
              <Package className="w-7 h-7 opacity-70" />
            </div>
            <div>
              <h3 className="font-serif font-medium text-base text-ink">
                Belum Ada Riwayat Pesanan
              </h3>
              <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
                Setelah Anda melakukan konfirmasi pesanan melalui admin atau WhatsApp, pesanan Anda akan dicatat di sini untuk memudahkan pesan ulang di kemudian hari.
              </p>
            </div>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
            >
              <span>Jelajahi Dupa Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
