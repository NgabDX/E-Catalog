"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import {
  sendCounterOffer,
  acceptNegotiation,
  rejectNegotiation,
  sendNegotiationMessage,
} from "@/lib/actions/negotiation";
import {
  Handshake,
  ArrowLeft,
  Store,
  MapPin,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  MessageSquare,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  Send,
  Truck,
  FileText,
} from "lucide-react";

interface Props {
  negotiation: any;
}

export function AdminNegotiationDetailClient({ negotiation: initialData }: Props) {
  const { showToast } = useToast();
  const [nego, setNego] = useState<any>(initialData);
  const [origin, setOrigin] = useState("");
  const [counterPrice, setCounterPrice] = useState<number>(
    initialData.offered_price_per_kg || initialData.requested_price_per_kg + 2500
  );
  const [counterMessage, setCounterMessage] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeModal, setActiveModal] = useState<"counter" | "reject" | "accept" | null>(null);

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);


  const handleSendCounter = async () => {
    if (!counterPrice || counterPrice <= 0) {
      showToast("Harga tawaran balik harus lebih dari 0.", "error");
      return;
    }
    setIsProcessing(true);
    try {
      const res = await sendCounterOffer({
        negotiation_id: nego.id,
        proposed_price_per_kg: counterPrice,
        message: counterMessage,
      });
      if (!res.success) throw new Error(res.error);
      showToast("Tawaran balik berhasil dikirim ke toko!", "success");
      setActiveModal(null);
      window.location.reload();
    } catch (err: any) {
      showToast(err?.message || "Gagal mengirim tawaran balik.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAcceptDeal = async () => {
    setIsProcessing(true);
    try {
      const res = await acceptNegotiation(nego.id, "supplier", "Admin Pabrik Bali Bagus");
      if (!res.success) throw new Error(res.error);
      showToast("Kesepakatan disetujui! Pesanan resmi berhasil diterbitkan.", "success");
      setActiveModal(null);
      window.location.reload();
    } catch (err: any) {
      showToast(err?.message || "Gagal menyetujui kesepakatan.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
      const res = await rejectNegotiation(nego.id, rejectReason, "Admin Pabrik Bali Bagus");
      if (!res.success) throw new Error(res.error);
      showToast("Penawaran telah ditolak.", "info");
      setActiveModal(null);
      window.location.reload();
    } catch (err: any) {
      showToast(err?.message || "Gagal menolak penawaran.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  // Safe HPP Calculation
  const hppPerKg = nego.hppPerKg || 38000;
  const activePrice = nego.offered_price_per_kg || nego.requested_price_per_kg;
  const isProfitable = activePrice > hppPerKg;
  const profitMarginPercent = activePrice > 0 ? Math.round(((activePrice - hppPerKg) / activePrice) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Back link & Header */}
      <div>
        <Link
          href="/admin/negotiations"
          className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-primary transition mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Negosiasi</span>
        </Link>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-serif font-bold text-ink">
                Tiket #{nego.ticket_number}
              </h1>
              <span className="text-xs px-3 py-1 rounded-full font-bold bg-primary/10 text-primary border border-primary/20">
                Status: {nego.status.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-ink-muted">
              Diajukan oleh <strong className="text-ink">{nego.shop_name}</strong> ({nego.pic_name}) dari Kabupaten {nego.regency}, Bali.
            </p>
          </div>

          {/* Action Buttons if still open */}
          {nego.status !== "converted_to_order" && nego.status !== "rejected" && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveModal("accept")}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shadow-xs flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Setujui Kesepakatan & Terbitkan Order</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("counter")}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-pressed transition shadow-xs flex items-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Kirim Tawaran Balik (Counter)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("reject")}
                className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition"
              >
                <span>Tolak</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Details & Items */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shop Profile & Target Offer Card */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-5 shadow-xs">
            <h2 className="font-serif font-bold text-ink text-base flex items-center gap-2 border-b border-canvas-border pb-3">
              <Store className="w-5 h-5 text-primary" />
              <span>Profil Toko & Rincian Pengajuan Nego</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-ink-subtle block">Nama Toko:</span>
                <span className="font-bold text-ink text-sm">{nego.shop_name}</span>
              </div>

              <div className="space-y-1">
                <span className="text-ink-subtle block">Nama Penanggung Jawab (PIC):</span>
                <span className="font-semibold text-ink">{nego.pic_name}</span>
              </div>

              <div className="space-y-1">
                <span className="text-ink-subtle block">Kontak WhatsApp:</span>
                <a
                  href={`https://wa.me/${nego.whatsapp_number.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{nego.whatsapp_number}</span>
                </a>
              </div>

              <div className="space-y-1">
                <span className="text-ink-subtle block">Wilayah Pengiriman (Bali):</span>
                <span className="font-semibold text-ink inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  <span>Kab. {nego.regency}, Bali</span>
                </span>
              </div>

              <div className="sm:col-span-2 space-y-1 pt-2 border-t border-canvas-border">
                <span className="text-ink-subtle block">Alamat Pengiriman Toko:</span>
                <span className="text-ink">{nego.address}</span>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <span className="text-ink-subtle block">Metode Pengiriman Dipilih:</span>
                <span className="font-semibold text-ink uppercase">{nego.shipping_option.replace("_", " ")}</span>
              </div>
            </div>
          </div>

          {/* Requested Items Table */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
            <div className="p-4 bg-canvas-light border-b border-canvas-border flex justify-between items-center">
              <span className="font-serif font-bold text-ink text-xs">
                Daftar Aroma & Kuantitas Kiloan ({nego.items.length} Item)
              </span>
              <span className="text-xs font-bold text-primary">
                Total: {nego.total_weight_kg} Kg
              </span>
            </div>

            <div className="divide-y divide-canvas-border">
              {nego.items.map((it: any) => (
                <div key={it.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-ink">{it.product_name}</div>
                    <div className="text-ink-muted">
                      Aroma: <strong className="text-ink">{it.aroma_name}</strong> | Stik: {it.stick_length} ({it.stick_color})
                    </div>
                  </div>
                  <div className="text-right space-y-0.5">
                    <div className="font-bold text-ink text-sm">{it.quantity_kg} Kg</div>
                    <div className="text-ink-subtle text-[11px]">
                      Tawaran: {formatRupiah(it.target_price_per_kg)}/kg
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Negotiation Messages Timeline */}
          <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-4 shadow-xs">
            <h3 className="font-serif font-bold text-ink text-sm flex items-center gap-2 border-b border-canvas-border pb-3">
              <MessageSquare className="w-4 h-4 text-primary" />
              <span>Riwayat Tawar-Menawar & Diskusi</span>
            </h3>

            <div className="space-y-3">
              {nego.messages.map((msg: any) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl text-xs space-y-1.5 ${
                    msg.sender_type === "supplier"
                      ? "bg-primary/5 border border-primary/20 text-ink ml-4"
                      : msg.sender_type === "system"
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                      : "bg-canvas-light border border-canvas-border text-ink mr-4"
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className={msg.sender_type === "supplier" ? "text-primary" : "text-ink-subtle"}>
                      {msg.sender_name} ({msg.sender_type.toUpperCase()})
                    </span>
                    <span className="text-ink-subtle">
                      {new Date(msg.created_at).toLocaleString("id-ID")}
                    </span>
                  </div>

                  {msg.proposed_price_per_kg && (
                    <div className="font-bold text-primary text-xs">
                      Tawaran Diajukan: {formatRupiah(msg.proposed_price_per_kg)} / Kg
                    </div>
                  )}

                  <p className="text-xs leading-relaxed">{msg.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Factory Profit Margin HPP Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-canvas-surface-dark text-on-dark rounded-3xl border border-canvas-border-dark p-6 sm:p-8 space-y-6 sticky top-24 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-canvas-border-dark">
              <div className="flex items-center gap-2 text-primary-on-dark">
                <TrendingUp className="w-5 h-5" />
                <h3 className="font-serif font-bold text-lg text-white">
                  Kalkulator Margin Pabrik (HPP)
                </h3>
              </div>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-primary/20 text-primary-on-dark font-bold">
                Internal Only
              </span>
            </div>

            <p className="text-xs text-shade-40 leading-relaxed">
              Analisis keuntungan pabrik untuk memastikan harga kesepakatan tidak di bawah modal pokok produksi.
            </p>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center text-shade-30">
                <span>Total Volume Order:</span>
                <span className="font-bold text-white text-sm">{nego.total_weight_kg} Kg</span>
              </div>

              <div className="flex justify-between items-center text-shade-30">
                <span>Harga Normal Sistem:</span>
                <span className="font-medium text-shade-40 line-through">
                  {formatRupiah(nego.original_system_price_per_kg)} / kg
                </span>
              </div>

              <div className="flex justify-between items-center text-emerald-400">
                <span>Harga Tawaran Toko:</span>
                <span className="font-bold text-emerald-300 text-sm">
                  {formatRupiah(nego.requested_price_per_kg)} / kg
                </span>
              </div>

              {nego.offered_price_per_kg && (
                <div className="flex justify-between items-center text-blue-300">
                  <span>Tawaran Balik Pabrik (Counter):</span>
                  <span className="font-bold text-blue-300 text-sm">
                    {formatRupiah(nego.offered_price_per_kg)} / kg
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-canvas-border-dark flex justify-between items-center text-shade-30">
                <span>Estimasi HPP Modal Pabrik:</span>
                <span className="font-mono text-shade-40">
                  {formatRupiah(hppPerKg)} / kg ({formatRupiah(nego.total_weight_kg * hppPerKg)})
                </span>
              </div>

              {/* Profit Box */}
              <div
                className={`p-4 rounded-2xl border space-y-1.5 ${
                  isProfitable
                    ? "bg-emerald-950/40 border-emerald-800/40 text-emerald-300"
                    : "bg-red-950/40 border-red-800/40 text-red-300"
                }`}
              >
                <div className="flex justify-between items-center font-bold text-sm">
                  <span>Estimasi Laba Bersih Pabrik:</span>
                  <span>{formatRupiah(nego.total_weight_kg * (activePrice - hppPerKg))}</span>
                </div>
                <div className="flex justify-between items-center text-xs opacity-90">
                  <span>Margin Keuntungan Pabrik:</span>
                  <span className="font-bold">{profitMarginPercent}%</span>
                </div>
              </div>
            </div>

            {/* Public Access Link */}
            <div className="pt-4 border-t border-canvas-border-dark space-y-2">
              <span className="text-[11px] text-shade-40 block">Tautan Ruang Nego Toko:</span>
              <div className="p-2.5 rounded-xl bg-canvas-night border border-canvas-border-dark text-[11px] font-mono text-primary-on-dark break-all flex items-center justify-between gap-2">
                <span>{origin ? `${origin}/nego/${nego.access_token}` : `/nego/${nego.access_token}`}</span>
                <button
                  type="button"
                  onClick={() => {
                    const fullUrl = `${window.location.origin}/nego/${nego.access_token}`;
                    navigator.clipboard.writeText(fullUrl);
                    showToast("Tautan ruang nego disalin!", "success");
                  }}
                  className="px-2 py-1 rounded bg-primary/20 hover:bg-primary/30 text-primary-on-dark text-[10px] font-sans font-bold flex-shrink-0 transition"
                >
                  Salin
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Modal: Counter Offer */}
      {activeModal === "counter" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas-card rounded-3xl border border-canvas-border max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-serif font-bold text-ink text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <span>Kirim Tawaran Balik (Counter-Offer)</span>
            </h3>

            <p className="text-xs text-ink-muted">
              Toko mengajukan Rp {Number(nego.requested_price_per_kg).toLocaleString("id-ID")}/kg. Masukkan nominal harga alternatif yang disetujui pabrik.
            </p>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink">
                  Tawaran Harga Baru per Kg (Rp)
                </label>
                <input
                  type="number"
                  step={500}
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-primary rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink">
                  Pesan Tambahan untuk Toko (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={counterMessage}
                  placeholder="Contoh: Kami bisa memberikan harga Rp 50.000/kg dan gratis pengantaran kargo ke Gianyar..."
                  onChange={(e) => setCounterMessage(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-canvas-light"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSendCounter}
                disabled={isProcessing}
                className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-pressed transition disabled:opacity-50"
              >
                {isProcessing ? "Mengirim..." : "Kirim Tawaran ke Toko"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Accept Deal */}
      {activeModal === "accept" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas-card rounded-3xl border border-canvas-border max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-serif font-bold text-ink text-lg flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
              <span>Konfirmasi Persetujuan Kesepakatan</span>
            </h3>

            <p className="text-xs text-ink-muted leading-relaxed">
              Anda akan menyetujui pesanan grosir sebanyak <strong>{nego.total_weight_kg} Kg</strong> seharga{" "}
              <strong className="text-emerald-700">
                Rp {Number(activePrice).toLocaleString("id-ID")} / Kg
              </strong>{" "}
              untuk toko <strong>{nego.shop_name}</strong>.
            </p>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <p className="font-bold">✓ Otomatisasi Sistem:</p>
              <p>• Status tiket berubah menjadi DEAL (Accepted).</p>
              <p>• Pesanan resmi otomatis diterbitkan di menu Pesanan Admin.</p>
              <p>• Link faktur siap dikirimkan ke WhatsApp toko.</p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-canvas-light"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAcceptDeal}
                disabled={isProcessing}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition disabled:opacity-50"
              >
                {isProcessing ? "Memproses..." : "Ya, Setujui & Buat Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject */}
      {activeModal === "reject" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas-card rounded-3xl border border-canvas-border max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-serif font-bold text-ink text-lg flex items-center gap-2 text-red-700">
              <XCircle className="w-5 h-5" />
              <span>Tolak Pengajuan Negosiasi</span>
            </h3>

            <p className="text-xs text-ink-muted">
              Masukkan alasan penolakan secara sopan untuk disampaikan kepada toko pembeli:
            </p>

            <textarea
              rows={3}
              value={rejectReason}
              placeholder="Contoh: Mohon maaf, untuk volume di bawah 50 kg harga tersebut belum mencukupi biaya bahan baku..."
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-canvas-light"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={isProcessing}
                className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition disabled:opacity-50"
              >
                {isProcessing ? "Memproses..." : "Tolak Penawaran"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
