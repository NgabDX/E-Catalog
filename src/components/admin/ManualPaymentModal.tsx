"use client";

import React, { useState, useTransition } from "react";
import { verifyManualPayment } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { CheckCircle2, X, AlertCircle } from "lucide-react";

interface ManualPaymentModalProps {
  orderId: string;
  orderNumber: string;
  totalAmount: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const COMMON_PAYMENT_METHODS = [
  "Transfer Bank BCA",
  "Transfer Bank Mandiri",
  "Transfer Bank BRI",
  "Transfer Bank BNI",
  "QRIS Manual",
  "Tunai / Cash",
  "COD (Bayar di Tempat)",
];

export function ManualPaymentModal({
  orderId,
  orderNumber,
  totalAmount,
  isOpen,
  onClose,
  onSuccess,
}: ManualPaymentModalProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [paymentMethod, setPaymentMethod] = useState(COMMON_PAYMENT_METHODS[0]);
  const [customMethod, setCustomMethod] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const selectedMethod = isCustom ? customMethod.trim() : paymentMethod;
    if (!selectedMethod) {
      setErrorMsg("Silakan pilih atau isi metode pembayaran.");
      return;
    }

    startTransition(async () => {
      const res = await verifyManualPayment({
        order_id: orderId,
        payment_method: selectedMethod,
        payment_reference: paymentReference.trim() || null,
        payment_note: paymentNote.trim() || null,
      });

      if (res.success) {
        success("Pembayaran berhasil diverifikasi dan stok produk telah dipotong!");
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res.error || "Gagal memverifikasi pembayaran.");
        error(res.error || "Gagal memverifikasi pembayaran.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-canvas-border shadow-2xl p-6 sm:p-8 space-y-6 animate-scale-up">
        <div className="flex items-center justify-between border-b border-canvas-border pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-ink">
                Verifikasi Pembayaran Manual
              </h3>
              <p className="text-[11px] text-ink-subtle">
                No. Pesanan: <strong className="text-ink font-mono">{orderNumber}</strong> &bull; Total:{" "}
                <strong className="text-primary">{totalAmount}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-canvas-cream transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">Metode Pembayaran:</label>
            {!isCustom ? (
              <div className="space-y-2">
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    if (e.target.value === "other") {
                      setIsCustom(true);
                    } else {
                      setPaymentMethod(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {COMMON_PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                  <option value="other">+ Metode Lainnya (Ketik Manual)...</option>
                </select>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customMethod}
                  onChange={(e) => setCustomMethod(e.target.value)}
                  placeholder="Cth: Transfer Bank Permata, DANA, dsb"
                  className="flex-1 px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
                <button
                  type="button"
                  onClick={() => setIsCustom(false)}
                  className="px-3 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream"
                >
                  Batal
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">
              Nomor Referensi Transfer / Approval Code (Opsional):
            </label>
            <input
              type="text"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="Cth: TRF-20260904-8891 atau 4 Digit Terakhir Rekening"
              className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">Catatan Verifikasi Pembayaran (Opsional):</label>
            <textarea
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              rows={2}
              placeholder="Cth: Bukti mutasi telah dicek di m-banking, transfer masuk atas nama Wayan."
              className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
            <strong>Perhatian:</strong> Memverifikasi pembayaran akan mengubah status pesanan menjadi{" "}
            <span className="font-semibold text-emerald-800">Pembayaran Dikonfirmasi (paid)</span> dan secara otomatis{" "}
            <strong>memotong kuantitas stok varian</strong> di gudang.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-canvas-border">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-xs disabled:opacity-50"
            >
              {isPending ? "Memverifikasi..." : "Konfirmasi Pembayaran Lunas"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
