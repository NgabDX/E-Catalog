"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatRupiah, formatDate } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { updateOrderStatus, addOrderAdminNote } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { OrderStatusTimeline } from "@/components/admin/OrderStatusTimeline";
import { ManualPaymentModal } from "@/components/admin/ManualPaymentModal";
import { CancelOrderModal } from "@/components/admin/CancelOrderModal";
import { ShippingModal } from "@/components/admin/ShippingModal";
import { AdminPaymentLinkCard } from "@/components/admin/AdminPaymentLinkCard";
import {
  ArrowLeft,
  User,
  MapPin,
  Package,
  Calendar,
  Phone,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Truck,
  CreditCard,
  Edit,
  History,
  Lock,
  MessageSquare,
  Sparkles,
  ExternalLink,
  Clock,
  Info,
  X,
} from "lucide-react";

interface AdminOrderDetailClientProps {
  order: any;
}

function renderSourceBadge(source?: string | null) {
  if (!source) {
    return <span className="text-ink-subtle text-xs">-</span>;
  }

  let label = source;
  let color = "bg-slate-50 text-slate-700 border-slate-200";

  switch (source.toLowerCase()) {
    case "admin_manual":
      label = "Manual Admin";
      color = "bg-purple-50 text-purple-700 border-purple-200";
      break;
    case "reorder_request":
      label = "Pesan Ulang";
      color = "bg-teal-50 text-teal-700 border-teal-200";
      break;
    case "customer_request":
      label = "Chat WhatsApp";
      color = "bg-emerald-50 text-emerald-700 border-emerald-200";
      break;
    default:
      label = source.replace(/_/g, " ");
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${color}`}
    >
      {label}
    </span>
  );
}

export function AdminOrderDetailClient({ order }: AdminOrderDetailClientProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  // Modal states
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false);

  // Confirmation dialog state for risky or irreversible status transitions
  const [confirmModal, setConfirmModal] = useState<{
    type: "processing" | "completed";
    title: string;
    message: string;
  } | null>(null);

  // Admin note state
  const [adminNote, setAdminNote] = useState(order.admin_note || "");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const address = order.address_snapshot as {
    label?: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    city: string;
    province: string;
    postal_code?: string | null;
    notes?: string | null;
  } | null;

  const handleProcessOrder = () => {
    setConfirmModal(null);
    startTransition(async () => {
      const res = await updateOrderStatus({
        order_id: order.id,
        to_status: "processing",
        note: "Pesanan disiapkan di gudang Bali Bagus",
      });
      if (res.success) {
        success("Pesanan berhasil ditandai Sedang Diproses!");
        router.refresh();
      } else {
        error(res.error || "Gagal memperbarui status.");
      }
    });
  };

  const handleCompleteOrder = () => {
    setConfirmModal(null);
    startTransition(async () => {
      const res = await updateOrderStatus({
        order_id: order.id,
        to_status: "completed",
        note: "Pesanan telah selesai diterima dan transaksi tuntas",
      });
      if (res.success) {
        success("Pesanan berhasil ditandai Selesai (completed)!");
        router.refresh();
      } else {
        error(res.error || "Gagal memperbarui status.");
      }
    });
  };

  const handleSaveAdminNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingNote(true);
    const res = await addOrderAdminNote({
      order_id: order.id,
      admin_note: adminNote.trim(),
    });
    setIsSavingNote(false);

    if (res.success) {
      success("Catatan internal admin berhasil disimpan!");
      router.refresh();
    } else {
      error(res.error || "Gagal menyimpan catatan admin.");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Navigation & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Pesanan</span>
        </Link>

        {/* Action Buttons Bar based on Current Status */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status: Pending */}
          {order.status === "pending" && (
            <>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(true)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                title="Verifikasi transfer / tunai dan potong stok otomatis"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verifikasi Pembayaran</span>
              </button>

              <Link
                href={`/admin/orders/${order.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition"
                title="Edit rincian item atau alamat pesanan pending"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Pesanan</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition"
                title="Batalkan pesanan (tidak ada restock karena status pending)"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Batalkan</span>
              </button>
            </>
          )}

          {/* Status: Paid */}
          {order.status === "paid" && (
            <>
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({
                    type: "processing",
                    title: "Konfirmasi Proses Pesanan",
                    message:
                      "Tandai pesanan ini sebagai 'Sedang Diproses' untuk memulai tahap pengemasan di gudang?",
                  })
                }
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Siapkan &amp; Proses Pesanan</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition"
                title="Batalkan pesanan dan kembalikan stok secara atomik"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Batalkan (Restock)</span>
              </button>
            </>
          )}

          {/* Status: Processing */}
          {order.status === "processing" && (
            <>
              <button
                type="button"
                onClick={() => setIsShippingModalOpen(true)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition"
                title="Input kurir dan nomor resi pengiriman"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Kirim Pesanan (Input Resi)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setConfirmModal({
                    type: "completed",
                    title: "Konfirmasi Penyelesaian Pesanan",
                    message:
                      "Tandai pesanan ini sebagai 'Selesai'? Pesanan yang telah selesai akan terkunci permanen.",
                  })
                }
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-soft hover:bg-sage/20 text-sage text-xs font-semibold transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tandai Selesai</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition"
                title="Batalkan pesanan dan kembalikan stok secara atomik"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Batalkan (Restock)</span>
              </button>
            </>
          )}

          {/* Status: Shipped */}
          {order.status === "shipped" && (
            <button
              type="button"
              onClick={() =>
                setConfirmModal({
                  type: "completed",
                  title: "Konfirmasi Penyelesaian Pesanan",
                  message:
                    "Apakah paket telah diterima dengan baik oleh pelanggan? Menandai pesanan selesai akan mengunci status secara permanen.",
                })
              }
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Selesaikan Pesanan</span>
            </button>
          )}

          {/* Status: Completed or Cancelled (Locked) */}
          {(order.status === "completed" || order.status === "cancelled") && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-canvas-cream border border-canvas-border text-ink-muted text-xs font-medium">
              <Lock className="w-3.5 h-3.5 text-ink-subtle" />
              <span>Status Terkunci ({order.status})</span>
            </span>
          )}
        </div>
      </div>

      {/* 2. Main Order Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-canvas-border pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-serif font-bold text-xl sm:text-2xl text-ink">
                {order.order_number}
              </h2>
              <OrderStatusBadge status={order.status} />
              {renderSourceBadge(order.source)}
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2.5 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-ink-subtle" />
                <span>
                  Dibuat:{" "}
                  <strong className="text-ink font-medium">
                    {formatDate(order.created_at)},{" "}
                    {new Date(order.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </strong>
                </span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-ink-subtle" />
                <span>
                  Terakhir Diperbarui:{" "}
                  <strong className="text-ink font-medium">
                    {formatDate(order.updated_at)},{" "}
                    {new Date(order.updated_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </strong>
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Cancellation Notice Banner if Cancelled */}
        {order.status === "cancelled" && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs space-y-1">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>Pesanan Telah Dibatalkan</span>
            </div>
            <p>
              <strong>Alasan Pembatalan:</strong> {order.cancellation_reason || "Tidak ada alasan spesifik"}
            </p>
            {order.cancelled_at && (
              <p className="text-[11px] text-red-600/80">
                Waktu Pembatalan: {formatDate(order.cancelled_at)},{" "}
                {new Date(order.cancelled_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                WIB
              </p>
            )}
          </div>
        )}

        {/* Customer & Address Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 3. Data Customer */}
          <div className="space-y-3 p-5 rounded-2xl bg-canvas-cream/50 border border-canvas-border">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                <span>Data Customer</span>
              </h3>
              {order.customer?.id && (
                <Link
                  href={`/admin/customers/${order.customer.id}`}
                  className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  <span>Detail Customer</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>

            <div className="space-y-2 text-xs divide-y divide-canvas-border/60">
              <div className="pt-1">
                <span className="text-ink-subtle text-[11px] block">Nama Lengkap:</span>
                <span className="font-semibold text-ink">{order.customer?.full_name || "Tanpa Nama"}</span>
              </div>
              <div className="pt-2">
                <span className="text-ink-subtle text-[11px] block">Email:</span>
                <span className="text-ink font-medium">{order.customer?.email || "-"}</span>
              </div>
              <div className="pt-2">
                <span className="text-ink-subtle text-[11px] block">WhatsApp:</span>
                {order.customer?.whatsapp_number ? (
                  <a
                    href={`https://wa.me/${order.customer.whatsapp_number.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>+{order.customer.whatsapp_number.replace(/\D/g, "")}</span>
                  </a>
                ) : (
                  <span className="text-ink-muted">-</span>
                )}
              </div>
            </div>
          </div>

          {/* 4. Alamat Snapshot (7 Field Lengkap) */}
          <div className="space-y-3 p-5 rounded-2xl bg-canvas-cream/50 border border-canvas-border">
            <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              <span>Alamat Snapshot (Transaksi)</span>
            </h3>

            {address ? (
              <div className="space-y-2 text-xs divide-y divide-canvas-border/60">
                <div className="pt-1 flex justify-between gap-2">
                  <div>
                    <span className="text-ink-subtle text-[11px] block">Nama Penerima:</span>
                    <span className="font-semibold text-ink">{address.recipient_name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-ink-subtle text-[11px] block">Nomor Telepon:</span>
                    <span className="font-medium text-ink">{address.recipient_phone}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-ink-subtle text-[11px] block">Alamat Lengkap:</span>
                  <span className="text-ink font-medium">{address.address_line}</span>
                </div>

                <div className="pt-2 grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-ink-subtle text-[11px] block">Kota / Kab:</span>
                    <span className="text-ink font-medium">{address.city}</span>
                  </div>
                  <div>
                    <span className="text-ink-subtle text-[11px] block">Provinsi:</span>
                    <span className="text-ink font-medium">{address.province}</span>
                  </div>
                  <div>
                    <span className="text-ink-subtle text-[11px] block">Kode Pos:</span>
                    <span className="text-ink font-medium">{address.postal_code || "-"}</span>
                  </div>
                </div>

                {address.notes && (
                  <div className="pt-2">
                    <span className="text-ink-subtle text-[11px] block">Catatan Alamat / Kurir:</span>
                    <span className="text-ink italic">{address.notes}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-ink-muted italic">Tidak ada snapshot alamat tersimpan.</p>
            )}
          </div>
        </div>

        {/* 5. Informasi Pembayaran Manual & Pengiriman */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Informasi Pembayaran Manual */}
          <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 space-y-2.5 text-xs">
            <h4 className="font-semibold text-emerald-950 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-700" />
              <span>Informasi Pembayaran Manual</span>
            </h4>

            {order.payment_method ? (
              <div className="space-y-1.5 text-emerald-950 divide-y divide-emerald-200/50">
                <div className="pt-1 flex justify-between">
                  <span className="text-emerald-800">Metode Pembayaran:</span>
                  <strong className="font-semibold">{order.payment_method}</strong>
                </div>
                <div className="pt-1.5 flex justify-between">
                  <span className="text-emerald-800">No. Referensi / Mutasi:</span>
                  <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                    {order.payment_reference || "-"}
                  </span>
                </div>
                {order.payment_note && (
                  <div className="pt-1.5">
                    <span className="text-emerald-800 block text-[11px]">Catatan Pembayaran:</span>
                    <span className="italic">{order.payment_note}</span>
                  </div>
                )}
                {order.payment_verified_at && (
                  <div className="pt-1.5 text-[11px] text-emerald-700 flex justify-between">
                    <span>Diverifikasi oleh: {order.payment_verified_by || "Admin"}</span>
                    <span>{formatDate(order.payment_verified_at)}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 py-1">
                <p className="text-emerald-900 text-xs italic">
                  Pembayaran belum diverifikasi. Pesanan masih menunggu bukti transfer / pelunasan.
                </p>
                {order.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition"
                  >
                    Verifikasi Sekarang
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Informasi Pengiriman */}
          <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-200/70 space-y-2.5 text-xs">
            <h4 className="font-semibold text-sky-950 flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-700" />
              <span>Informasi Pengiriman</span>
            </h4>

            {order.courier ? (
              <div className="space-y-1.5 text-sky-950 divide-y divide-sky-200/50">
                <div className="pt-1 flex justify-between">
                  <span className="text-sky-800">Kurir / Ekspedisi:</span>
                  <strong className="font-semibold">{order.courier}</strong>
                </div>
                <div className="pt-1.5 flex justify-between">
                  <span className="text-sky-800">Nomor Resi / AWB:</span>
                  <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-sky-200">
                    {order.tracking_number || "-"}
                  </span>
                </div>
                {order.shipped_at && (
                  <div className="pt-1.5 text-[11px] text-sky-700 flex justify-between">
                    <span>Waktu Pengiriman:</span>
                    <span>{formatDate(order.shipped_at)}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 py-1">
                <p className="text-sky-900 text-xs italic">
                  Belum ada data pengiriman atau nomor resi yang dicatat.
                </p>
                {order.status === "processing" && (
                  <button
                    type="button"
                    onClick={() => setIsShippingModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-semibold hover:bg-sky-700 transition"
                  >
                    Input Resi Pengiriman
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5.1 Track A: Online Payment Link Management */}
      <AdminPaymentLinkCard order={order} />

      {/* 6. Item Snapshot Table (Immutable Snapshot Data) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <h3 className="font-serif font-semibold text-base text-ink flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            <span>Rincian Item Dupa (Snapshot Permanen)</span>
          </h3>
          <span className="text-[11px] text-ink-subtle">
            {order.items?.length || 0} item terdaftar
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-cream/60 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-4 py-3">Produk &amp; Varian</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3 text-right">Harga Satuan</th>
                <th className="px-4 py-3 text-center">Kuantitas</th>
                <th className="px-4 py-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {order.items?.map((item: any) => (
                <tr key={item.id} className="hover:bg-canvas-cream/20 transition">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-ink text-sm">{item.product_name_snapshot}</p>
                    <p className="text-ink-muted text-xs">
                      Varian: <span className="font-medium text-ink">{item.variant_name_snapshot}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-ink-subtle">
                    {item.sku_snapshot || "-"}
                  </td>
                  <td className="px-4 py-3.5 text-right font-medium text-ink">
                    {formatRupiah(item.price_snapshot)}
                  </td>
                  <td className="px-4 py-3.5 text-center font-bold text-ink">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-primary sm:text-sm">
                    {formatRupiah(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 7. Pricing Calculations */}
        <div className="p-5 rounded-2xl bg-canvas-cream border border-canvas-border space-y-2 text-xs">
          <div className="flex justify-between text-ink-muted">
            <span>Subtotal Produk</span>
            <span className="font-medium text-ink">{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-muted">
            <span>Ongkos Kirim</span>
            <span className="font-medium text-ink">{formatRupiah(order.shipping_cost)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Potongan Diskon</span>
              <span className="font-medium">-{formatRupiah(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-ink pt-3 border-t border-canvas-border">
            <span>Total Tagihan Akhir</span>
            <span className="text-primary text-lg">{formatRupiah(order.total)}</span>
          </div>
        </div>

        {/* 8. Catatan Customer jika ada */}
        {order.customer_note && (
          <div className="p-4 rounded-xl bg-canvas-cream/50 border border-canvas-border text-xs space-y-1">
            <span className="font-semibold text-ink-muted block text-[10px] uppercase tracking-wider">
              Catatan dari Pelanggan:
            </span>
            <p className="text-ink">{order.customer_note}</p>
          </div>
        )}
      </div>

      {/* 9. Catatan Internal Admin (Rahasia Toko) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span>Catatan Internal Admin (Memo Rahasia Toko)</span>
          </h3>
          <span className="text-[11px] text-ink-subtle flex items-center gap-1">
            <Lock className="w-3 h-3" />
            <span>Tidak tampil ke customer</span>
          </span>
        </div>

        <form onSubmit={handleSaveAdminNote} className="space-y-3 text-xs">
          <textarea
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            rows={3}
            placeholder="Tulis catatan internal untuk pesanan ini (misal: histori transfer, permintaan khusus packing, preferensi customer)..."
            className="w-full p-3 rounded-2xl border border-canvas-border bg-canvas-cream/30 text-ink focus:outline-none focus:ring-1 focus:ring-primary resize-none text-xs"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingNote}
              className="px-4 py-2 rounded-xl bg-ink text-white font-semibold hover:bg-ink/80 transition disabled:opacity-50"
            >
              {isSavingNote ? "Menyimpan..." : "Simpan Catatan Admin"}
            </button>
          </div>
        </form>
      </div>

      {/* 10. Audit Trail: Riwayat Perubahan Status */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <h3 className="font-serif font-semibold text-sm text-ink flex items-center gap-2 border-b border-canvas-border pb-3">
          <History className="w-4 h-4 text-primary" />
          <span>Riwayat Status &amp; Jejak Audit Transaksi</span>
        </h3>
        <OrderStatusTimeline histories={order.status_histories || []} />
      </div>

      {/* Confirmation Modal for Process or Complete Actions */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl border border-canvas-border shadow-2xl p-6 sm:p-8 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-canvas-border pb-3">
              <div className="flex items-center gap-2 text-ink">
                <Info className="w-5 h-5 text-primary" />
                <h3 className="font-serif font-bold text-base">{confirmModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-canvas-cream transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              {confirmModal.message}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                disabled={isPending}
                className="px-4 py-2 rounded-xl border border-canvas-border hover:bg-canvas-cream text-xs font-medium text-ink transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal.type === "processing") {
                    handleProcessOrder();
                  } else if (confirmModal.type === "completed") {
                    handleCompleteOrder();
                  }
                }}
                disabled={isPending}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
              >
                {isPending ? "Memproses..." : "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Modals */}
      <ManualPaymentModal
        orderId={order.id}
        orderNumber={order.order_number}
        totalAmount={formatRupiah(order.total)}
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={() => router.refresh()}
      />

      <CancelOrderModal
        orderId={order.id}
        orderNumber={order.order_number}
        orderStatus={order.status}
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onSuccess={() => router.refresh()}
      />

      <ShippingModal
        orderId={order.id}
        orderNumber={order.order_number}
        isOpen={isShippingModalOpen}
        onClose={() => setIsShippingModalOpen(false)}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
