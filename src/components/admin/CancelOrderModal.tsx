"use client";

import React, { useState, useTransition } from "react";
import { cancelOrder } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { AlertTriangle, X } from "lucide-react";

interface CancelOrderModalProps {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const COMMON_CANCEL_REASONS = [
  "Customer membatalkan",
  "Stok tidak tersedia",
  "Pembayaran tidak dikonfirmasi",
  "Alamat tidak valid",
  "Lainnya",
];

export function CancelOrderModal({
  orderId,
  orderNumber,
  orderStatus,
  isOpen,
  onClose,
  onSuccess,
}: CancelOrderModalProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [selectedReason, setSelectedReason] = useState(COMMON_CANCEL_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  if (!isOpen) return null;

  const isRestockTriggered = orderStatus === "paid" || orderStatus === "processing";
  const finalReason = isCustom ? customReason.trim() : selectedReason;

  const handlePromptConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!finalReason) {
      setErrorMsg("Silakan pilih atau isi alasan pembatalan pesanan.");
      return;
    }

    setIsConfirming(true);
  };

  const handleExecuteCancel = () => {
    setErrorMsg(null);

    startTransition(async () => {
      const res = await cancelOrder({
        order_id: orderId,
        cancellation_reason: finalReason,
        note: note.trim() || null,
      });

      if (res.success) {
        success(
          isRestockTriggered
            ? "Pesanan berhasil dibatalkan dan stok produk telah dikembalikan ke gudang!"
            : "Pesanan berhasil dibatalkan."
        );
        onSuccess();
        handleCloseModal();
      } else {
        setErrorMsg(res.error || "Gagal membatalkan pesanan.");
        error(res.error || "Gagal membatalkan pesanan.");
        setIsConfirming(false);
      }
    });
  };

  const handleCloseModal = () => {
    setIsConfirming(false);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-canvas-border shadow-2xl p-6 sm:p-8 space-y-6 animate-scale-up">
        <div className="flex items-center justify-between border-b border-canvas-border pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-ink">
                Batalkan Pesanan
              </h3>
              <p className="text-[11px] text-ink-subtle">
                No. Pesanan: <strong className="text-ink font-mono">{orderNumber}</strong> &bull; Status:{" "}
                <strong className="capitalize">{orderStatus}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            disabled={isPending}
            className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-canvas-cream transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {errorMsg}
          </div>
        )}

        {!isConfirming ? (
          /* Form Input Alasan & Catatan */
          <form onSubmit={handlePromptConfirm} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-ink block">Alasan Pembatalan (Wajib):</label>
              {!isCustom ? (
                <select
                  value={selectedReason}
                  onChange={(e) => {
                    if (e.target.value === "Lainnya") {
                      setIsCustom(true);
                      setCustomReason("");
                    } else {
                      setSelectedReason(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {COMMON_CANCEL_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    placeholder="Ketik alasan pembatalan..."
                    className="flex-1 px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustom(false);
                      setSelectedReason(COMMON_CANCEL_REASONS[0]);
                    }}
                    className="px-3 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream"
                  >
                    Pilihan Default
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-ink block">Catatan Tambahan (Opsional):</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Cth: Dikonfirmasi via WhatsApp, customer ganti pesanan..."
                className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
            </div>

            {/* Banner Informasi Restock */}
            {isRestockTriggered ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] space-y-1">
                <strong className="block">Dampak Stok (Restock Otomatis):</strong>
                <p>
                  Pesanan berstatus <strong>{orderStatus}</strong> telah memotong stok gudang. Pembatalan akan secara otomatis{" "}
                  <span className="font-semibold text-emerald-800">mengembalikan kuantitas stok varian (+Qty)</span> dan mencatat riwayat mutasi stok.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-canvas-cream border border-canvas-border text-ink-muted text-[11px]">
                Pesanan masih berstatus <em>pending</em> (belum mengurangi stok), sehingga pembatalan tidak melakukan pengembalian stok.
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-canvas-border">
              <button
                type="button"
                disabled={isPending}
                onClick={handleCloseModal}
                className="px-4 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream transition"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition shadow-xs disabled:opacity-50"
              >
                Lanjutkan Pembatalan
              </button>
            </div>
          </form>
        ) : (
          /* Confirmation Dialog Step */
          <div className="space-y-4 text-xs animate-fade-in">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
              <div className="flex items-start gap-2.5 text-red-950">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm">Konfirmasi Pembatalan Permanen</h4>
                  <p className="text-xs text-red-800 mt-1 leading-relaxed">
                    Apakah Anda yakin ingin membatalkan pesanan <strong>{orderNumber}</strong>?
                  </p>
                </div>
              </div>

              <div className="bg-white/80 p-3 rounded-xl border border-red-200/60 text-xs space-y-1 text-ink">
                <div>
                  <span className="text-ink-subtle">Alasan Pembatalan:</span>{" "}
                  <strong>{finalReason}</strong>
                </div>
                {note.trim() && (
                  <div>
                    <span className="text-ink-subtle">Catatan Tambahan:</span>{" "}
                    <span className="italic">{note.trim()}</span>
                  </div>
                )}
                <div>
                  <span className="text-ink-subtle">Kebijakan Stok:</span>{" "}
                  <strong className={isRestockTriggered ? "text-emerald-700" : "text-ink-muted"}>
                    {isRestockTriggered
                      ? "Stok akan dikembalikan ke gudang (+Qty)"
                      : "Tidak ada perubahan stok (status pending)"}
                  </strong>
                </div>
              </div>

              <p className="text-[11px] text-red-700 font-medium">
                Peringatan: Status &apos;cancelled&apos; bersifat permanen (terkunci) dan tidak dapat diubah kembali.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-canvas-border">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setIsConfirming(false)}
                className="px-4 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream transition"
              >
                Kembali ke Form
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleExecuteCancel}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition shadow-xs disabled:opacity-50"
              >
                {isPending ? "Membatalkan..." : "Ya, Konfirmasi Batalkan Pesanan"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
