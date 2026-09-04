"use client";

import React from "react";
import Link from "next/link";
import { ReorderValidationResult } from "@/types/fase2";
import { generateReorderWhatsAppLink } from "@/lib/utils/whatsapp";
import { formatRupiah } from "@/lib/utils";
import { trackEvent } from "@/lib/actions/analytics";
import {
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MessageCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

interface ReorderClientProps {
  reorderData: ReorderValidationResult;
  whatsappNumber: string;
}

export function ReorderClient({ reorderData, whatsappNumber }: ReorderClientProps) {
  const whatsappUrl = generateReorderWhatsAppLink(reorderData, whatsappNumber);

  return (
    <div className="space-y-6 max-w-3xl">
      <Link
        href={`/account/orders/${reorderData.order_id}`}
        className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Kembali ke Detail Pesanan</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            Konfirmasi Pesan Ulang
          </span>
          <h1 className="text-2xl font-serif text-ink font-semibold mt-1">
            Pesan Ulang: {reorderData.order_number}
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Sistem telah memeriksa ketersediaan produk, varian, dan stok terkini dari pesanan lama Anda.
          </p>
        </div>

        {/* Warning Perubahan Harga jika ada */}
        {reorderData.has_price_change && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block">Catatan Perubahan Harga:</strong>
              Terdapat perbedaan harga pada varian tertentu dibandingkan saat pesanan lama dibuat. Total harga final akan dikonfirmasikan oleh admin via WhatsApp.
            </div>
          </div>
        )}

        {/* 1. Item yang Tersedia (Stok Cukup) */}
        {reorderData.available_items.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span>Item Tersedia ({reorderData.available_items.length})</span>
            </h3>

            <div className="border border-canvas-border rounded-2xl overflow-hidden divide-y divide-canvas-border">
              {reorderData.available_items.map((it, idx) => (
                <div
                  key={idx}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-canvas-cream/20"
                >
                  <div>
                    <div className="font-medium text-ink text-sm">
                      {it.original_name}
                    </div>
                    <div className="text-ink-subtle">
                      Ukuran: {it.original_variant} &bull; Jumlah: {it.original_quantity} buah
                    </div>
                    {it.price_changed && (
                      <div className="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>Harga sekarang: {formatRupiah(it.current_price)} (sebelumnya {formatRupiah(it.original_price)})</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-primary sm:text-sm">
                      {formatRupiah(it.current_price * it.original_quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Item Stok Kurang */}
        {reorderData.insufficient_stock_items && reorderData.insufficient_stock_items.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Item Stok Kurang ({reorderData.insufficient_stock_items.length})</span>
            </h3>

            <div className="border border-amber-200 rounded-2xl overflow-hidden divide-y divide-amber-100 bg-amber-50/40">
              {reorderData.insufficient_stock_items.map((it, idx) => (
                <div key={idx} className="p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <div className="font-medium text-ink text-sm">
                        {it.original_name}
                      </div>
                      <div className="text-amber-800 font-medium">
                        Ukuran: {it.original_variant} &bull; Stok tersisa: {it.current_stock} buah (pesanan lama: {it.original_quantity} buah)
                      </div>
                      {it.price_changed && (
                        <div className="text-[11px] text-amber-700 mt-0.5">
                          Harga sekarang: {formatRupiah(it.current_price)} (sebelumnya {formatRupiah(it.original_price)})
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                      Stok Kurang ({it.current_stock}/{it.original_quantity})
                    </span>
                  </div>

                  {/* Rekomendasi Produk Alternatif di Kategori yang Sama */}
                  {it.alternative_products && it.alternative_products.length > 0 && (
                    <div className="p-3 bg-white rounded-xl border border-canvas-border space-y-2">
                      <div className="text-[11px] font-semibold text-ink flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-primary" />
                        <span>Alternatif Dupa Serupa ({it.alternative_products[0].category_name}):</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {it.alternative_products.map((alt) => (
                          <Link
                            key={alt.id}
                            href={`/produk/${alt.slug}`}
                            target="_blank"
                            className="p-2 rounded-lg bg-canvas-cream hover:bg-canvas-surface border border-canvas-border transition text-left block"
                          >
                            <div className="font-medium text-ink truncate text-[11px]">
                              {alt.name}
                            </div>
                            <div className="text-[10px] text-primary font-semibold">
                              Mulai {formatRupiah(alt.minPrice)}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Item yang Tidak Tersedia / Habis */}
        {reorderData.unavailable_items && reorderData.unavailable_items.length > 0 && (
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-red-600" />
              <span>Item Tidak Tersedia / Habis ({reorderData.unavailable_items.length})</span>
            </h3>

            <div className="border border-red-200 rounded-2xl overflow-hidden divide-y divide-red-100 bg-red-50/40">
              {reorderData.unavailable_items.map((it, idx) => (
                <div key={idx} className="p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <div className="font-medium text-ink text-sm line-through opacity-70">
                        {it.original_name}
                      </div>
                      <div className="text-red-600 font-medium">
                        Ukuran: {it.original_variant} &bull; Saat ini produk nonaktif atau stok habis
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                      Tidak Tersedia
                    </span>
                  </div>

                  {/* Rekomendasi Produk Alternatif di Kategori yang Sama */}
                  {it.alternative_products && it.alternative_products.length > 0 && (
                    <div className="p-3 bg-white rounded-xl border border-canvas-border space-y-2">
                      <div className="text-[11px] font-semibold text-ink flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-primary" />
                        <span>Rekomendasi Dupa Pengganti ({it.alternative_products[0].category_name}):</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {it.alternative_products.map((alt) => (
                          <Link
                            key={alt.id}
                            href={`/produk/${alt.slug}`}
                            target="_blank"
                            className="p-2 rounded-lg bg-canvas-cream hover:bg-canvas-surface border border-canvas-border transition text-left block"
                          >
                            <div className="font-medium text-ink truncate text-[11px]">
                              {alt.name}
                            </div>
                            <div className="text-[10px] text-primary font-semibold">
                              Mulai {formatRupiah(alt.minPrice)}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        {reorderData.eligible_to_reorder ? (
          <div className="pt-4 border-t border-canvas-border space-y-3">
            <Link
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent({
                  event_name: "reorder_click",
                  order_id: reorderData.order_id,
                  metadata: { action: "whatsapp_send", order_number: reorderData.order_number },
                }).catch(() => {});
              }}
              className="w-full inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-pill bg-[#25D366] text-white font-semibold text-sm hover:bg-[#20bd5a] transition shadow-md"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Kirim Rincian Pesan Ulang ke WhatsApp</span>
            </Link>
            <p className="text-[11px] text-ink-subtle text-center">
              Pesan WhatsApp otomatis akan terisi rincian produk yang tersedia. Admin kami akan segera memproses konfirmasi Anda.
            </p>
          </div>
        ) : (
          <div className="pt-4 border-t border-canvas-border text-center space-y-3">
            <p className="text-xs text-red-600 font-medium">
              {reorderData.reason || "Mohon maaf, semua item pada pesanan ini saat ini belum tersedia untuk dipesan ulang."}
            </p>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
            >
              <span>Buka Katalog Dupa yang Tersedia</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
