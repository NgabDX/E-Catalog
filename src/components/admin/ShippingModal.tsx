"use client";

import React, { useState, useTransition } from "react";
import { updateOrderStatus } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { Truck, X } from "lucide-react";

interface ShippingModalProps {
  orderId: string;
  orderNumber: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const COMMON_COURIERS = [
  "JNE Express",
  "J&T Express",
  "SiCepat Ekspres",
  "Anteraja",
  "Ninja Xpress",
  "POS Indonesia",
  "GoSend / GrabExpress",
  "Kurir Internal Bali Bagus",
];

export function ShippingModal({
  orderId,
  orderNumber,
  isOpen,
  onClose,
  onSuccess,
}: ShippingModalProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [courier, setCourier] = useState(COMMON_COURIERS[0]);
  const [customCourier, setCustomCourier] = useState("");
  const [isCustomCourier, setIsCustomCourier] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shippingNote, setShippingNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const finalCourier = isCustomCourier ? customCourier.trim() : courier;

    startTransition(async () => {
      const res = await updateOrderStatus({
        order_id: orderId,
        to_status: "shipped",
        courier: finalCourier || null,
        tracking_number: trackingNumber.trim() || null,
        note: shippingNote.trim() || null,
      });

      if (res.success) {
        success("Status pesanan berhasil diperbarui menjadi Dikirim (shipped)!");
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res.error || "Gagal memperbarui status pengiriman.");
        error(res.error || "Gagal memperbarui status pengiriman.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-canvas-border shadow-2xl p-6 sm:p-8 space-y-6 animate-scale-up">
        <div className="flex items-center justify-between border-b border-canvas-border pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-ink">
                Kirim Pesanan (Tandai Shipped)
              </h3>
              <p className="text-[11px] text-ink-subtle">
                No. Pesanan: <strong className="text-ink font-mono">{orderNumber}</strong>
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
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">Ekspedisi / Kurir Pengiriman:</label>
            {!isCustomCourier ? (
              <select
                value={courier}
                onChange={(e) => {
                  if (e.target.value === "other") {
                    setIsCustomCourier(true);
                  } else {
                    setCourier(e.target.value);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {COMMON_COURIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="other">+ Kurir Lainnya (Ketik Manual)...</option>
              </select>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customCourier}
                  onChange={(e) => setCustomCourier(e.target.value)}
                  placeholder="Ketik nama ekspedisi / kurir..."
                  className="flex-1 px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
                <button
                  type="button"
                  onClick={() => setIsCustomCourier(false)}
                  className="px-3 py-2 rounded-xl border border-canvas-border text-ink hover:bg-canvas-cream"
                >
                  Pilihan Default
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">
              Nomor Resi Pengiriman (Airwaybill / Tracking Number):
            </label>
            <input
              type="text"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Cth: JNE1234567890 atau JT987654321"
              className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink font-mono focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-ink block">Catatan Pengiriman (Opsional):</label>
            <textarea
              value={shippingNote}
              onChange={(e) => setShippingNote(e.target.value)}
              rows={2}
              placeholder="Cth: Paket telah diserahkan ke kurir jemput paket sore ini."
              className="w-full px-3 py-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            />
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
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold transition shadow-xs disabled:opacity-50"
            >
              {isPending ? "Menyimpan..." : "Konfirmasi Pesanan Dikirim"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
