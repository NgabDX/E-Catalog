"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import {
  acceptNegotiation,
  sendNegotiationMessage,
} from "@/lib/actions/negotiation";
import {
  Handshake,
  Store,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Send,
  ArrowRight,
  Phone,
  ShieldCheck,
  TrendingUp,
  Sparkles,
} from "lucide-react";

interface Props {
  negotiation: any;
}

export function NegotiationRoomClient({ negotiation: initialData }: Props) {
  const { showToast } = useToast();
  const [nego, setNego] = useState<any>(initialData);
  const [replyMessage, setReplyMessage] = useState("");
  const [counterPrice, setCounterPrice] = useState<number | undefined>(undefined);
  const [isSending, setIsSending] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setIsSending(true);
    try {
      const res = await sendNegotiationMessage(
        nego.access_token,
        replyMessage,
        "buyer",
        nego.pic_name,
        counterPrice
      );
      if (!res.success) throw new Error(res.error);
      showToast("Pesan penyesuaian berhasil dikirim ke pabrik!", "success");
      setReplyMessage("");
      setCounterPrice(undefined);
      window.location.reload();
    } catch (err: any) {
      showToast(err?.message || "Gagal mengirim pesan.", "error");
    } finally {
      setIsSending(false);
    }
  };

  const handleAcceptSupplierOffer = async () => {
    setIsAccepting(true);
    try {
      const res = await acceptNegotiation(nego.id, "buyer", nego.pic_name);
      if (!res.success) throw new Error(res.error);
      showToast("Kesepakatan disetujui! Pesanan resmi Anda telah diterbitkan.", "success");
      window.location.reload();
    } catch (err: any) {
      showToast(err?.message || "Gagal menyetujui tawaran.", "error");
    } finally {
      setIsAccepting(false);
    }
  };

  const activePrice = nego.offered_price_per_kg || nego.requested_price_per_kg;

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-8">
      {/* Header Banner */}
      <div className="bg-canvas-card rounded-3xl border border-canvas-border p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-canvas-border">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-primary">
              <Handshake className="w-5 h-5" />
              <span className="font-mono text-xs font-bold">TIKET #{nego.ticket_number}</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-ink">
              Ruang Negosiasi Harga B2B: {nego.shop_name}
            </h1>
          </div>

          <div className="self-start sm:self-center">
            {nego.status === "counter_offered" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold animate-pulse">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Pabrik Mengirimkan Tawaran Balik</span>
              </span>
            ) : nego.status === "accepted" || nego.status === "converted_to_order" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Kesepakatan Selesai (DEAL)</span>
              </span>
            ) : nego.status === "rejected" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 text-red-800 border border-red-200 text-xs font-bold">
                <XCircle className="w-3.5 h-3.5" />
                <span>Penawaran Ditutup</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>Menunggu Respon Pabrik</span>
              </span>
            )}
          </div>
        </div>

        {/* Counter Offer Callout Banner */}
        {nego.status === "counter_offered" && (
          <div className="bg-gradient-to-r from-blue-50 via-white to-blue-50 border border-blue-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-blue-900 font-serif font-bold text-sm">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Pabrik Bali Bagus Menawarkan Harga Khusus untuk Toko Anda!</span>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              Tawaran awal toko: <span className="line-through">{formatRupiah(nego.requested_price_per_kg)}/kg</span>. Pabrik menyetujui harga terbaik pada:{" "}
              <strong className="text-primary text-sm">{formatRupiah(nego.offered_price_per_kg)} / Kg</strong> untuk total volume <strong>{nego.total_weight_kg} Kg</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleAcceptSupplierOffer}
                disabled={isAccepting}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shadow-xs flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAccepting ? "Memproses..." : "Setujui Tawaran & Kunci Pesanan Ini"}</span>
              </button>

              <a
                href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890"}?text=${encodeURIComponent(
                  `Halo Pabrik Bali Bagus, kami dari toko ${nego.shop_name} ingin mendiskusikan tawaran balik untuk tiket ${nego.ticket_number}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl border border-canvas-border bg-canvas-card text-ink text-xs font-semibold hover:bg-canvas-light transition flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>Diskusi Lanjutan via WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* Order Converted Callout */}
        {(nego.status === "converted_to_order" || nego.status === "accepted") && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-serif font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Kesepakatan Berhasil Disetujui!</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Pesanan grosir Anda telah resmi diterbitkan oleh pabrik dengan harga kesepakatan{" "}
              <strong>{formatRupiah(activePrice)} / Kg</strong>. Tim admin pabrik akan segera memproses penyiapan dupa dan pengantaran kargo ke alamat toko Anda di Kab. {nego.regency}, Bali.
            </p>
          </div>
        )}

        {/* Summary Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
          <div className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border space-y-1">
            <span className="text-ink-subtle block">Total Volume Pesanan:</span>
            <span className="font-bold text-ink text-sm">{nego.total_weight_kg} Kg</span>
          </div>

          <div className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border space-y-1">
            <span className="text-ink-subtle block">Harga Tawaran Aktif:</span>
            <span className="font-bold text-primary text-sm">{formatRupiah(activePrice)} / Kg</span>
          </div>

          <div className="p-3.5 rounded-xl bg-canvas-light border border-canvas-border space-y-1">
            <span className="text-ink-subtle block">Tujuan Pengiriman:</span>
            <span className="font-semibold text-ink">Kab. {nego.regency}, Bali</span>
          </div>
        </div>
      </div>

      {/* Rincian Item Dupa (Itemized Multi-Product Breakdown) */}
      <div className="bg-canvas-card rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="p-4 bg-canvas-light border-b border-canvas-border flex justify-between items-center text-xs">
          <span className="font-serif font-bold text-ink">
            Rincian Harga & Varian Aroma Dupa ({nego.items.length} Jenis Produk)
          </span>
          <span className="font-bold text-primary">
            Total: {nego.total_weight_kg} Kg
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-light text-ink-subtle uppercase text-[10px] tracking-wider border-b border-canvas-border">
              <tr>
                <th className="p-3.5">Varian Aroma</th>
                <th className="p-3.5 text-center">Volume</th>
                <th className="p-3.5 text-right">Target Toko</th>
                <th className="p-3.5 text-right">Tawaran Pabrik</th>
                <th className="p-3.5 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {nego.items.map((it: any) => {
                const hasCounter = it.offered_price_per_kg !== null && it.offered_price_per_kg !== undefined;
                const activeItemPrice = hasCounter ? it.offered_price_per_kg : (it.target_price_per_kg || nego.requested_price_per_kg);
                const itemSubtotal = it.quantity_kg * activeItemPrice;

                return (
                  <tr key={it.id} className="hover:bg-canvas-light/60 transition">
                    <td className="p-3.5">
                      <div className="font-bold text-ink">{it.product_name}</div>
                      <div className="text-ink-muted text-[11px]">
                        Aroma: <strong className="text-ink">{it.aroma_name}</strong> | Stik {it.stick_color} ({it.stick_length})
                      </div>
                    </td>
                    <td className="p-3.5 text-center font-bold text-ink">
                      {it.quantity_kg} Kg
                    </td>
                    <td className="p-3.5 text-right font-medium text-ink">
                      {formatRupiah(it.target_price_per_kg || nego.requested_price_per_kg)}/kg
                    </td>
                    <td className="p-3.5 text-right">
                      {hasCounter ? (
                        <span className="font-bold text-primary">
                          {formatRupiah(it.offered_price_per_kg)}/kg
                        </span>
                      ) : (
                        <span className="text-ink-subtle text-[11px] italic">Menunggu respon</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right font-bold text-ink">
                      {formatRupiah(itemSubtotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discussion Timeline */}
      <div className="bg-canvas-card rounded-2xl border border-canvas-border p-6 space-y-4 shadow-xs">
        <h3 className="font-serif font-bold text-ink text-sm flex items-center gap-2 border-b border-canvas-border pb-3">
          <MessageSquare className="w-4 h-4 text-primary" />
          <span>Percakapan Negosiasi dengan Pabrik</span>
        </h3>

        <div className="space-y-3">
          {nego.messages.map((msg: any) => (
            <div
              key={msg.id}
              className={`p-4 rounded-2xl text-xs space-y-1.5 ${
                msg.sender_type === "buyer"
                  ? "bg-primary/5 border border-primary/20 text-ink ml-6"
                  : msg.sender_type === "system"
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                  : "bg-canvas-light border border-canvas-border text-ink mr-6"
              }`}
            >
              <div className="flex justify-between items-center text-[10px] font-bold">
                <span className={msg.sender_type === "buyer" ? "text-primary font-serif" : "text-ink-subtle"}>
                  {msg.sender_name} ({msg.sender_type === "buyer" ? "Toko Anda" : "Pabrik Bali Bagus"})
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

        {/* Reply Form if still open */}
        {nego.status !== "converted_to_order" && nego.status !== "rejected" && (
          <form onSubmit={handleSendMessage} className="pt-4 border-t border-canvas-border space-y-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-1/3">
                <label className="text-[11px] font-semibold text-ink-subtle block mb-1">
                  Revisi Harga Tawaran Baru (Opsional):
                </label>
                <input
                  type="number"
                  step={500}
                  placeholder="Rp / Kg"
                  value={counterPrice || ""}
                  onChange={(e) => setCounterPrice(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary font-bold text-primary"
                />
              </div>

              <div className="flex-1">
                <label className="text-[11px] font-semibold text-ink-subtle block mb-1">
                  Pesan Tanggapan ke Pabrik:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Tulis pesan atau pertanyaan penyesuaian..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={isSending || !replyMessage.trim()}
                className="self-end px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-pressed transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? "Mengirim..." : "Kirim"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
