"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Link2,
  Copy,
  MessageCircle,
  Clock,
  Plus,
  XCircle,
  CheckCircle2,
  ExternalLink,
  AlertTriangle,
  Receipt,
  HelpCircle,
  RotateCcw,
} from "lucide-react";
import { formatRupiah, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import {
  createPaymentLink,
  cancelPaymentLink,
  resendPaymentLink,
} from "@/lib/actions/payment";

interface AdminPaymentLinkCardProps {
  order: any;
}

function renderAttemptStatusBadge(status: string) {
  switch (status?.toLowerCase()) {
    case "paid":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          <span>Lunas</span>
        </span>
      );
    case "pending_payment":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" />
          <span>Menunggu</span>
        </span>
      );
    case "needs_review":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
          <AlertTriangle className="w-3 h-3 text-rose-600" />
          <span>Butuh Review</span>
        </span>
      );
    case "expired":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
          <XCircle className="w-3 h-3 text-gray-400" />
          <span>Kedaluwarsa</span>
        </span>
      );
    case "failed":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-3 h-3 text-red-600" />
          <span>Gagal</span>
        </span>
      );
    case "cancelled":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          <XCircle className="w-3 h-3 text-slate-500" />
          <span>Dibatalkan</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-50 text-gray-600 border border-gray-200">
          {status}
        </span>
      );
  }
}

export function AdminPaymentLinkCard({ order }: AdminPaymentLinkCardProps) {
  const router = useRouter();
  const { success, error, info } = useToast();
  const [isPending, startTransition] = useTransition();
  const [selectedHours, setSelectedHours] = useState(24);

  // Cari link pembayaran aktif terbaru
  const activeLink = order.payment_links?.find(
    (l: any) => l.status === "active" && new Date(l.expired_at) > new Date()
  );

  // Link pembayaran terbaru (apapun statusnya)
  const latestLink = order.payment_links?.[0];

  // Riwayat percobaan pembayaran (order.payments)
  const paymentAttempts = order.payments || [];

  // Pengecekan status needs_review pada payment attempts
  const needsReviewPayment = paymentAttempts.find(
    (p: any) => p.status === "needs_review"
  );

  // Pengecekan apakah ada active link tetapi amount berbeda dengan order.total
  const isAmountMismatchWithLink =
    activeLink && Math.abs(activeLink.amount - order.total) > 0.01;

  const handleCreate = () => {
    startTransition(async () => {
      const res = await createPaymentLink(order.id, selectedHours);
      if (res.success && res.paymentLink) {
        success("Payment Link berhasil dibuat!");
        router.refresh();
      } else {
        error(res.error || "Gagal membuat Payment Link.");
      }
    });
  };

  const handleCancel = (linkId: string) => {
    if (!window.confirm("Apakah Anda yakin ingin membatalkan link pembayaran ini?")) return;

    startTransition(async () => {
      const res = await cancelPaymentLink(linkId);
      if (res.success) {
        success("Payment Link berhasil dibatalkan.");
        router.refresh();
      } else {
        error(res.error || "Gagal membatalkan Payment Link.");
      }
    });
  };

  const handleCopyLink = (token: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/pay/${token}`;
    navigator.clipboard.writeText(url);
    success("Tautan pembayaran berhasil disalin ke clipboard!");
  };

  const handleSendWa = (linkId: string) => {
    startTransition(async () => {
      const res = await resendPaymentLink(linkId);
      if (res.success && res.waNumber && res.waMessage) {
        const waUrl = `https://wa.me/${res.waNumber}?text=${res.waMessage}`;
        window.open(waUrl, "_blank");
        success("Membuka WhatsApp untuk mengirim ulang tautan pembayaran...");
      } else {
        error(res.error || "Gagal menyiapkan pesan WhatsApp.");
      }
    });
  };

  return (
    <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-5">
      {/* 1. Header & Overall Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-canvas-border pb-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-primary" />
          <h3 className="font-serif font-semibold text-sm text-ink">
            Status Pembayaran &amp; Payment Gateway (Track A)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {order.status === "paid" || order.status === "completed" ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" /> Status: Terbayar Lunas
            </span>
          ) : needsReviewPayment ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              <AlertTriangle className="w-3 h-3 text-rose-600" /> Status: Butuh Peninjauan
            </span>
          ) : activeLink ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              <Clock className="w-3 h-3" /> Menunggu Pembayaran
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200">
              Belum Terbayar
            </span>
          )}

          {activeLink && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-green-50 text-green-700 border border-green-200">
              <CheckCircle2 className="w-3 h-3" /> Link Aktif
            </span>
          )}
        </div>
      </div>

      {/* 2. Warning Banners (Needs Review & Amount Mismatch) */}
      {needsReviewPayment && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 animate-pulse">
          <div className="flex items-center gap-2 font-semibold text-rose-800 text-sm">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Perhatian: Transaksi Memerlukan Peninjauan Manual (Needs Review)</span>
          </div>
          <p>
            Ditemukan laporan transaksi yang memerlukan verifikasi manual oleh admin.
            {needsReviewPayment.failure_reason && (
              <span className="font-semibold block mt-0.5">
                Alasan: &quot;{needsReviewPayment.failure_reason}&quot;
              </span>
            )}
          </p>
          <p className="text-[11px] text-rose-700/80">
            Status pesanan tidak otomatis ditandai lunas sebelum admin melakukan verifikasi penerimaan dana.
          </p>
        </div>
      )}

      {isAmountMismatchWithLink && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
          <div className="flex items-center gap-2 font-semibold text-amber-800 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Peringatan: Total Pesanan Telah Berubah (Amount Mismatch)</span>
          </div>
          <p>
            Total pesanan saat ini (<strong>{formatRupiah(order.total)}</strong>) berbeda dengan nominal pada Payment Link aktif (<strong>{formatRupiah(activeLink.amount)}</strong>).
            Link lama akan otomatis dinyatakan tidak valid saat dibuka customer. Harap batalkan dan buat Payment Link baru.
          </p>
        </div>
      )}

      {/* 3. Section Payment Link Aktif */}
      {activeLink ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-canvas-cream border border-canvas-border space-y-2.5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-ink-subtle text-[11px]">URL Pembayaran:</span>
              <div className="font-mono text-primary font-medium text-xs break-all">
                /pay/{activeLink.token}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-canvas-border/60">
              <div>
                <span className="text-ink-subtle text-[11px] block">Jumlah Tagihan:</span>
                <span className="font-semibold text-ink">{formatRupiah(activeLink.amount)}</span>
              </div>
              <div>
                <span className="text-ink-subtle text-[11px] block">Batas Kedaluwarsa:</span>
                <span className="text-amber-800 font-medium">
                  {formatDate(activeLink.expired_at)},{" "}
                  {new Date(activeLink.expired_at).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  WITA
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyLink(activeLink.token)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-cream transition"
            >
              <Copy className="w-3.5 h-3.5 text-primary" />
              <span>Salin Link</span>
            </button>

            {order.customer?.whatsapp_number && (
              <button
                type="button"
                onClick={() => handleSendWa(activeLink.id)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition disabled:opacity-50"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Kirim Ulang via WhatsApp</span>
              </button>
            )}

            <Link
              href={`/pay/${activeLink.token}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Halaman /pay</span>
            </Link>

            <button
              type="button"
              onClick={() => handleCancel(activeLink.id)}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition disabled:opacity-50 ml-auto"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Batalkan Link</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-ink-subtle leading-relaxed">
            {order.status === "pending"
              ? "Belum ada link pembayaran aktif untuk pesanan ini. Buat payment link agar pelanggan dapat membayar langsung melalui tautan aman /pay/[token]."
              : `Pesanan ini berstatus "${order.status}". Payment link baru tidak diperlukan.`}
          </p>

          {order.status === "pending" && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-xs text-ink">
                <span>Masa Berlaku:</span>
                <select
                  value={selectedHours}
                  onChange={(e) => setSelectedHours(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-canvas-border text-xs bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value={12}>12 Jam</option>
                  <option value={24}>24 Jam (1 Hari)</option>
                  <option value={48}>48 Jam (2 Hari)</option>
                  <option value={72}>72 Jam (3 Hari)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition disabled:opacity-50 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isPending ? "Membuat Link..." : "Buat Payment Link Sekarang"}</span>
              </button>
            </div>
          )}

          {latestLink && latestLink.status !== "active" && (
            <div className="p-3 rounded-xl bg-canvas-cream/60 border border-canvas-border text-[11px] text-ink-subtle flex items-center justify-between">
              <span>
                Link Terakhir: <strong className="font-mono">/pay/{latestLink.token.slice(0, 10)}...</strong> (Status:{" "}
                <span className="uppercase font-semibold">{latestLink.status}</span>)
              </span>
              <span>{formatDate(latestLink.created_at)}</span>
            </div>
          )}
        </div>
      )}

      {/* 4. Riwayat Percobaan Pembayaran (Payment Attempts) */}
      {paymentAttempts.length > 0 && (
        <div className="pt-4 border-t border-canvas-border space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-xs text-ink flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-primary" />
              <span>Riwayat Percobaan Pembayaran (Payment Attempts)</span>
            </h4>
            <span className="text-[11px] text-ink-subtle">
              {paymentAttempts.length} percobaan tercatat
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-canvas-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas-cream/60 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="px-3.5 py-2.5">Waktu</th>
                  <th className="px-3.5 py-2.5">Provider</th>
                  <th className="px-3.5 py-2.5">ID Transaksi / Ref</th>
                  <th className="px-3.5 py-2.5">Metode</th>
                  <th className="px-3.5 py-2.5 text-right">Nominal</th>
                  <th className="px-3.5 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border">
                {paymentAttempts.map((attempt: any) => (
                  <tr key={attempt.id} className="hover:bg-canvas-cream/20 transition">
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-ink">
                      {formatDate(attempt.paid_at || attempt.created_at)}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span className="font-mono uppercase text-[10px] font-semibold text-ink">
                        {attempt.provider}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap font-mono text-[10px] text-ink-subtle">
                      {attempt.provider_payment_id}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-ink">
                      {attempt.payment_method || "-"}
                    </td>
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-semibold text-ink">
                      {formatRupiah(attempt.amount)}
                    </td>
                    <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                      {renderAttemptStatusBadge(attempt.status)}
                      {attempt.failure_reason && (
                        <div
                          className="text-[10px] text-rose-600 max-w-[140px] truncate mt-0.5 mx-auto"
                          title={attempt.failure_reason}
                        >
                          {attempt.failure_reason}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
