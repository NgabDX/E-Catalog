"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  QrCode,
  CreditCard,
  Building2,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { PaymentLinkValidationResult, processPaymentLinkPayment } from "@/lib/actions/payment";
import { useToast } from "@/components/ui/Toast";

interface PayClientProps {
  initialResult: PaymentLinkValidationResult;
  token: string;
  supportWaNumber?: string;
}

export function PayClient({ initialResult, token, supportWaNumber = "6281234567890" }: PayClientProps) {
  const { success, error } = useToast();
  const [isProcessing, startTransition] = useTransition();
  const [selectedMethod, setSelectedMethod] = useState("QRIS");
  const [result, setResult] = useState(initialResult);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const cleanWa = supportWaNumber.replace(/[^0-9]/g, "");

  // 1. Kasus Token Tidak Ditemukan
  if (!result.found) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-canvas-border shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <XCircle className="w-6 h-6" />
          </div>
          <h1 className="font-serif font-bold text-xl text-ink">Link Tidak Ditemukan</h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            {result.errorMessage || "Tautan pembayaran tidak valid atau telah dihapus dari sistem."}
          </p>
          <div className="pt-2">
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
            >
              <span>Buka Katalog Dupa</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { paymentLink, order, code } = result;

  // 2. Kasus Sukses Bayar Baru Saja
  if (paymentSuccess) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-green-200 shadow-sm text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto ring-8 ring-green-50/50 animate-in zoom-in-50 duration-300">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-green-700 uppercase tracking-wider">
              Pembayaran Terverifikasi
            </span>
            <h1 className="font-serif font-bold text-2xl text-ink">Terima Kasih!</h1>
            <p className="text-xs text-ink-muted leading-relaxed">
              Pembayaran untuk pesanan <strong className="text-ink">#{order.order_number}</strong> sebesar{" "}
              <strong className="text-primary">{formatRupiah(paymentLink.amount)}</strong> telah berhasil kami terima.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-canvas-cream border border-canvas-border text-left text-xs space-y-2">
            <div className="flex justify-between text-ink-subtle">
              <span>Metode Pembayaran:</span>
              <span className="font-medium text-ink">{selectedMethod}</span>
            </div>
            <div className="flex justify-between text-ink-subtle">
              <span>Status Pesanan:</span>
              <span className="font-semibold text-green-700">Lunas (Paid)</span>
            </div>
            <div className="flex justify-between text-ink-subtle">
              <span>Waktu Pembayaran:</span>
              <span className="font-medium text-ink">Baru Saja</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <Link
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                `Halo Bali Bagus, saya telah berhasil menyelesaikan pembayaran pesanan #${order.order_number} sebesar ${formatRupiah(
                  paymentLink.amount
                )}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Konfirmasi via WhatsApp</span>
            </Link>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-full border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-cream transition active:scale-[0.98]"
            >
              <span>Kembali ke Katalog Dupa</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Kasus Link Tidak Valid (Expired, Cancelled, Already Paid, Amount Mismatch)
  if (!result.valid) {
    const errorConfigs: Record<string, { title: string; icon: any; color: string; bg: string }> = {
      EXPIRED: {
        title: "Link Pembayaran Kedaluwarsa",
        icon: Clock,
        color: "text-amber-600",
        bg: "bg-amber-50",
      },
      LINK_CANCELLED: {
        title: "Link Pembayaran Dibatalkan",
        icon: XCircle,
        color: "text-red-600",
        bg: "bg-red-50",
      },
      ORDER_CANCELLED: {
        title: "Pesanan Telah Dibatalkan",
        icon: AlertTriangle,
        color: "text-red-600",
        bg: "bg-red-50",
      },
      ALREADY_PAID: {
        title: "Pesanan Sudah Lunas",
        icon: CheckCircle2,
        color: "text-green-600",
        bg: "bg-green-50",
      },
      AMOUNT_MISMATCH: {
        title: "Biaya Pesanan Telah Berubah",
        icon: AlertTriangle,
        color: "text-amber-600",
        bg: "bg-amber-50",
      },
    };

    const cfg = errorConfigs[code] || {
      title: "Tidak Dapat Memproses Pembayaran",
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    };
    const Icon = cfg.icon;

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-canvas-border shadow-xs text-center space-y-4">
          <div className={`w-14 h-14 rounded-2xl ${cfg.bg} ${cfg.color} flex items-center justify-center mx-auto`}>
            <Icon className="w-7 h-7" />
          </div>
          <h1 className="font-serif font-bold text-xl text-ink">{cfg.title}</h1>
          <p className="text-xs text-ink-muted leading-relaxed">{result.errorMessage}</p>

          <div className="p-4 rounded-2xl bg-canvas-cream border border-canvas-border text-left text-xs space-y-1.5">
            <div className="flex justify-between text-ink-subtle">
              <span>Nomor Pesanan:</span>
              <span className="font-medium text-ink">#{order?.order_number || "-"}</span>
            </div>
            <div className="flex justify-between text-ink-subtle">
              <span>Total Tagihan:</span>
              <span className="font-semibold text-primary">{formatRupiah(paymentLink?.amount || order?.total || 0)}</span>
            </div>
            <div className="flex justify-between text-ink-subtle">
              <span>Status Pesanan:</span>
              <span className="font-medium text-ink uppercase">{order?.status || "-"}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <Link
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                `Halo CS Bali Bagus, saya mengalami kendala pada link pembayaran pesanan #${order?.order_number}. Pesan error: ${result.errorMessage}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi CS via WhatsApp</span>
            </Link>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-full border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-cream transition active:scale-[0.98]"
            >
              <span>Buka Katalog Dupa</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. Kasus Link Valid & Siap Dibayar
  const handlePayNow = () => {
    startTransition(async () => {
      const res = await processPaymentLinkPayment(token, selectedMethod);
      if (res.success) {
        success("Pembayaran berhasil diverifikasi!");
        setPaymentSuccess(true);
      } else {
        error(res.error || "Gagal memproses pembayaran.");
      }
    });
  };

  const orderDate = new Date(order.created_at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const expiryDate = new Date(paymentLink.expired_at).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-1 pt-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Tautan Pembayaran Resmi</span>
        </div>
        <h1 className="font-serif font-bold text-2xl text-ink">Bali Bagus Dupa Harum</h1>
        <p className="text-xs text-ink-muted">Selesaikan pembayaran untuk memproses pesanan dupa abu dingin Anda.</p>
      </div>

      {/* Expiry Alert Banner */}
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            Batas Waktu Pembayaran: <strong>{expiryDate} WITA</strong>
          </span>
        </div>
        <span className="text-[10px] font-semibold bg-amber-200/60 px-2 py-0.5 rounded-md">
          Menunggu Pembayaran
        </span>
      </div>

      {/* Order Summary Card */}
      <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-canvas-border pb-4">
          <div>
            <div className="text-[11px] font-semibold text-ink-subtle uppercase tracking-wider">Nomor Pesanan</div>
            <div className="font-serif font-bold text-lg text-ink">#{order.order_number}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-ink-subtle">Tanggal Pesanan</div>
            <div className="text-xs font-medium text-ink">{orderDate}</div>
          </div>
        </div>

        {/* Customer Snapshot */}
        <div className="text-xs text-ink-subtle space-y-0.5">
          <div>
            Penerima: <strong className="text-ink">{order.customer.full_name}</strong>
          </div>
          {order.customer.whatsapp_number && (
            <div>
              WhatsApp: <span className="font-mono text-ink">{order.customer.whatsapp_number}</span>
            </div>
          )}
        </div>

        {/* Item Snapshots */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-semibold text-ink-subtle uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-primary" />
            Rincian Item Dupa
          </h3>

          <div className="divide-y divide-canvas-border/60">
            {order.items.map((item: any) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate">{item.product_name_snapshot}</div>
                  <div className="text-[11px] text-ink-subtle">
                    Varian: {item.variant_name_snapshot} &bull; {item.quantity} pcs x {formatRupiah(item.price_snapshot)}
                  </div>
                </div>
                <div className="text-right font-semibold text-ink flex-shrink-0">
                  {formatRupiah(item.line_total)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Calculation */}
        <div className="pt-3 border-t border-canvas-border space-y-1.5 text-xs">
          <div className="flex justify-between text-ink-subtle">
            <span>Subtotal Produk:</span>
            <span>{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-subtle">
            <span>Ongkos Kirim:</span>
            <span>{formatRupiah(order.shipping_cost)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-700 font-medium">
              <span>Diskon:</span>
              <span>-{formatRupiah(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-serif font-bold text-ink pt-2 border-t border-canvas-border">
            <span>Total Tagihan:</span>
            <span className="text-primary">{formatRupiah(paymentLink.amount)}</span>
          </div>
        </div>
      </div>

      {/* Payment Method Selector (Simulation for Track A) */}
      <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4">
        <h3 className="text-xs font-semibold text-ink uppercase tracking-wider flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-primary" />
          Pilih Metode Pembayaran
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: "QRIS", label: "QRIS Instant", desc: "Scan via BCA, GoPay, OVO, Dana", icon: QrCode },
            { id: "Virtual Account BCA", label: "VA BCA", desc: "Otomatis terverifikasi", icon: Building2 },
            { id: "Transfer Bank Manual", label: "Transfer Manual", desc: "Konfirmasi transfer cepat", icon: CreditCard },
          ].map((m) => {
            const Icon = m.icon;
            const isSelected = selectedMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMethod(m.id)}
                className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 ${
                  isSelected
                    ? "border-primary bg-primary/5 text-ink ring-1 ring-primary"
                    : "border-canvas-border hover:bg-canvas-cream text-ink-muted"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-4 h-4 ${isSelected ? "text-primary" : "text-ink-subtle"}`} />
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink">{m.label}</div>
                  <div className="text-[10px] text-ink-subtle leading-tight">{m.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sandbox Notice */}
        <div className="p-3 rounded-xl bg-canvas-cream text-[11px] text-ink-subtle leading-relaxed flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sage flex-shrink-0" />
          <span>
            Sistem pembayaran resmi e-catalog dupa dengan verifikasi inventori live dan pencatatan riwayat aman.
          </span>
        </div>
      </div>

      {/* Pay Action Button */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handlePayNow}
          disabled={isProcessing}
          className="w-full py-4 rounded-full bg-primary text-white font-serif font-bold text-base hover:bg-primary-pressed transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] active:translate-y-[1px]"
        >
          <span>{isProcessing ? "Memproses Pembayaran..." : `Bayar Sekarang (${formatRupiah(paymentLink.amount)})`}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-center text-[11px] text-ink-subtle">
          Ada kendala atau ingin bertanya?{" "}
          <a
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
              `Halo Bali Bagus, saya butuh bantuan untuk link pembayaran pesanan #${order.order_number}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-medium hover:underline"
          >
            Hubungi Customer Service via WhatsApp
          </a>
        </p>
      </div>
    </div>
  );
}
