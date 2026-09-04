"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  MessageCircle,
  Play,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { formatRupiah, cn } from "@/lib/utils";
import { triggerAutoCancelPendingOrders } from "@/lib/actions/settings";
import { useToast } from "@/components/ui/Toast";
import { PendingFollowUpOrder, LowStockVariantItem } from "@/types/fase4";

interface DashboardAlertsProps {
  pendingOrders: PendingFollowUpOrder[];
  pendingOver24h?: PendingFollowUpOrder[];
  pendingOver72h?: PendingFollowUpOrder[];
  lowStockVariants: LowStockVariantItem[];
  autoCancelEnabled: boolean;
  autoCancelHours: number;
}

export function DashboardAlerts({
  pendingOrders,
  pendingOver24h,
  pendingOver72h,
  lowStockVariants,
  autoCancelEnabled,
  autoCancelHours,
}: DashboardAlertsProps) {
  const { success, error, info } = useToast();
  const [isPending, startTransition] = useTransition();
  const [ordersList, setOrdersList] = useState(pendingOrders);
  const [filterTab, setFilterTab] = useState<"all" | "24h" | "72h">("all");

  const ordersOver72h = ordersList.filter((o) => o.hours_pending >= 72);
  const ordersOver24h = ordersList.filter((o) => o.hours_pending >= 24);

  const displayedOrders =
    filterTab === "72h"
      ? ordersOver72h
      : filterTab === "24h"
      ? ordersOver24h
      : ordersList;

  const handleRunAutoCancel = () => {
    if (
      !window.confirm(
        `Jalankan auto-cancel sekarang? Pesanan berstatus pending yang berumur lebih dari ${autoCancelHours} jam akan otomatis dibatalkan.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await triggerAutoCancelPendingOrders();
      if (res.success) {
        if (res.cancelled_count && res.cancelled_count > 0) {
          success(
            `Berhasil membatalkan ${res.cancelled_count} pesanan pending kadaluarsa (${res.cancelled_orders?.join(", ")}). Stok produk telah dipastikan aman.`
          );
          setOrdersList((prev) =>
            prev.filter((o) => !res.cancelled_orders?.includes(o.order_number))
          );
        } else {
          info("Tidak ada pesanan pending yang melewati batas waktu auto-cancel.");
        }
      } else {
        error(res.error || "Gagal memproses auto-cancel.");
      }
    });
  };

  const hasAlerts = ordersList.length > 0 || lowStockVariants.length > 0;

  if (!hasAlerts) {
    return (
      <div className="p-5 rounded-2xl bg-sage-soft/60 border border-sage/20 flex items-center gap-3.5 text-sage">
        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
        <div className="text-xs">
          <span className="font-semibold">Semua Berjalan Lancar:</span> Tidak ada pesanan
          tertunda yang membutuhkan follow-up dan stok semua varian dupa aman di atas batas minimum.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          Pusat Peringatan & Tindakan Operasional
        </h3>

        {autoCancelEnabled && (
          <button
            onClick={handleRunAutoCancel}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium hover:bg-amber-100 transition disabled:opacity-50 shadow-xs"
            title={`Cek dan batalkan pesanan pending > ${autoCancelHours} jam`}
          >
            <Play className="w-3 h-3" />
            <span>{isPending ? "Memeriksa..." : "Jalankan Auto-Cancel"}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending Orders Needing Follow-up */}
        {ordersList.length > 0 ? (
          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h4 className="text-xs font-semibold text-amber-900">
                  Follow-up Pesanan Pending ({ordersList.length})
                </h4>
              </div>

              {/* Sub-filter Tabs: > 24 jam & > 72 jam */}
              <div className="flex items-center gap-1 bg-amber-100/60 p-0.5 rounded-lg border border-amber-200/70 text-[10px]">
                <button
                  type="button"
                  onClick={() => setFilterTab("all")}
                  className={cn(
                    "px-2 py-1 rounded font-medium transition",
                    filterTab === "all"
                      ? "bg-white text-ink shadow-xs font-semibold"
                      : "text-amber-800 hover:text-ink"
                  )}
                >
                  Semua ({ordersList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("24h")}
                  className={cn(
                    "px-2 py-1 rounded font-medium transition",
                    filterTab === "24h"
                      ? "bg-white text-ink shadow-xs font-semibold"
                      : "text-amber-800 hover:text-ink"
                  )}
                >
                  &gt; 24 Jam ({ordersOver24h.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("72h")}
                  className={cn(
                    "px-2 py-1 rounded font-medium transition",
                    filterTab === "72h"
                      ? "bg-white text-ink shadow-xs font-semibold"
                      : "text-amber-800 hover:text-ink"
                  )}
                >
                  &gt; 72 Jam ({ordersOver72h.length})
                </button>
              </div>
            </div>

            <p className="text-[11px] text-amber-800/90 leading-relaxed">
              Pesanan pending berikut belum diverifikasi pembayarannya. Hubungi pelanggan via WhatsApp
              untuk konfirmasi transfer sebelum dibatalkan otomatis.
            </p>

            {displayedOrders.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-100/40 text-center text-xs text-amber-800">
                Tidak ada pesanan pending pada kategori filter ini.
              </div>
            ) : (
              <div className="divide-y divide-amber-200/60 max-h-72 overflow-y-auto pr-1 space-y-2">
                {displayedOrders.map((order) => {
                  const cleanPhone = (order.customer_phone || "").replace(/[^0-9]/g, "");
                  const waNumber = cleanPhone.startsWith("0")
                    ? "62" + cleanPhone.slice(1)
                    : cleanPhone.startsWith("62")
                    ? cleanPhone
                    : "62" + cleanPhone;

                  const waMessage = encodeURIComponent(
                    `Halo Kak ${order.customer_name}, kami dari E-Catalog Dupa Harum Bali Bagus ingin mengonfirmasi pesanan #${order.order_number} dengan total ${formatRupiah(
                      order.total
                    )}. Apakah ada kendala dalam proses transfer pembayaran? Terima kasih banyak!`
                  );

                  const isCritical = order.hours_pending >= 72;

                  return (
                    <div
                      key={order.id}
                      className="pt-2.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="font-semibold text-ink flex items-center gap-1.5 flex-wrap">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="hover:text-primary transition underline decoration-dotted font-mono"
                          >
                            #{order.order_number}
                          </Link>
                          {isCritical ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-semibold border border-red-200">
                              &gt; 72 Jam ({order.hours_pending} jam)
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium border border-amber-200">
                              &gt; 24 Jam ({order.hours_pending} jam)
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-ink-subtle flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-ink">{order.customer_name}</span>
                          <span>&bull;</span>
                          <span className="font-semibold text-primary">{formatRupiah(order.total)}</span>
                          <span>&bull;</span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-ink-muted">
                            <Calendar className="w-3 h-3 text-ink-subtle" />
                            {new Date(order.created_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-center">
                        {order.customer_phone && (
                          <a
                            href={`https://wa.me/${waNumber}?text=${waMessage}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-600 text-white text-[11px] font-medium hover:bg-green-700 transition shadow-xs"
                            title="Kirim pesan follow-up WA"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat WA</span>
                          </a>
                        )}
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-[11px] font-medium hover:bg-amber-100 transition shadow-xs"
                          title="Lihat Detail Pesanan"
                        >
                          <span>Detail</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-white border border-canvas-border space-y-2 flex flex-col justify-center text-center">
            <CheckCircle2 className="w-6 h-6 text-green-600 mx-auto" />
            <div className="text-xs font-semibold text-ink">Pesanan Pending Terkendali</div>
            <p className="text-[11px] text-ink-subtle">
              Tidak ada pesanan tertunda yang melebihi batas waktu konfirmasi pembayaran.
            </p>
          </div>
        )}

        {/* Low Stock Variants */}
        {lowStockVariants.length > 0 ? (
          <div className="p-5 rounded-2xl bg-red-50/70 border border-red-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <h4 className="text-xs font-semibold text-red-900">
                  Peringatan Stok Menipis ({lowStockVariants.length})
                </h4>
              </div>
              <span className="text-[10px] text-red-700 bg-red-100 px-2 py-0.5 rounded-full font-medium">
                Perlu Restock
              </span>
            </div>

            <p className="text-[11px] text-red-800/90 leading-relaxed">
              Varian produk dupa berikut memiliki stok pada atau di bawah ambang batas minimum.
              Segera perbarui inventaris agar ketersediaan produk tetap terjaga.
            </p>

            <div className="divide-y divide-red-200/60 max-h-72 overflow-y-auto pr-1">
              {lowStockVariants.map((variant) => (
                <div
                  key={variant.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-ink truncate">
                      {variant.product_name}
                    </div>
                    <div className="text-[11px] text-ink-subtle flex items-center gap-2">
                      <span>Varian: {variant.variant_name}</span>
                      {variant.sku && <span>&bull; SKU: {variant.sku}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0 text-right">
                    <div className="text-[11px]">
                      <span className="font-bold text-red-700">{variant.stock} pcs</span>
                      <span className="text-ink-subtle text-[10px] block">
                        Batas: {variant.threshold} pcs
                      </span>
                    </div>

                    <Link
                      href={`/admin/products/${variant.product_id}/edit`}
                      className="p-1 rounded-lg hover:bg-red-100 text-red-900 transition"
                      title="Edit Stok Produk"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-white border border-canvas-border space-y-2 flex flex-col justify-center text-center">
            <CheckCircle2 className="w-6 h-6 text-green-600 mx-auto" />
            <div className="text-xs font-semibold text-ink">Inventaris Aman</div>
            <p className="text-[11px] text-ink-subtle">
              Semua varian dupa memiliki stok yang mencukupi di atas batas minimum.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
