"use client";

import React, { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
  DollarSign,
  Receipt,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import { formatRupiah, formatDate } from "@/lib/utils";
import { AdminPaymentsResult } from "@/lib/actions/payment";

interface AdminPaymentsClientProps {
  initialData: AdminPaymentsResult;
  currentStatus: string;
  currentSearch: string;
  currentPage: number;
}

const STATUS_FILTERS = [
  { key: "all", label: "Semua Status" },
  { key: "paid", label: "Lunas" },
  { key: "pending_payment", label: "Menunggu Bayar" },
  { key: "needs_review", label: "Perlu Review" },
  { key: "expired", label: "Kedaluwarsa" },
  { key: "failed", label: "Gagal" },
  { key: "cancelled", label: "Dibatalkan" },
  { key: "unpaid", label: "Belum Bayar" },
  { key: "refunded", label: "Dikembalikan" },
];

function renderPaymentStatusBadge(status: string) {
  switch (status.toLowerCase()) {
    case "paid":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          <span>Lunas</span>
        </span>
      );
    case "pending_payment":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" />
          <span>Menunggu</span>
        </span>
      );
    case "needs_review":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
          <AlertTriangle className="w-3 h-3 text-rose-600" />
          <span>Butuh Review</span>
        </span>
      );
    case "expired":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
          <XCircle className="w-3 h-3 text-gray-400" />
          <span>Kedaluwarsa</span>
        </span>
      );
    case "failed":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-3 h-3 text-red-600" />
          <span>Gagal</span>
        </span>
      );
    case "cancelled":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          <XCircle className="w-3 h-3 text-slate-500" />
          <span>Dibatalkan</span>
        </span>
      );
    case "refunded":
    case "partially_refunded":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          <HelpCircle className="w-3 h-3 text-purple-600" />
          <span>Refund</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200">
          {status}
        </span>
      );
  }
}

export function AdminPaymentsClient({
  initialData,
  currentStatus,
  currentSearch,
  currentPage,
}: AdminPaymentsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: payments, total, totalPages, metrics } = initialData;

  const updateFilters = (newParams: { status?: string; search?: string; page?: number }) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()));

    if (newParams.status !== undefined) {
      if (newParams.status === "all") {
        current.delete("status");
      } else {
        current.set("status", newParams.status);
      }
      current.delete("page");
    }

    if (newParams.search !== undefined) {
      if (!newParams.search.trim()) {
        current.delete("search");
      } else {
        current.set("search", newParams.search.trim());
      }
      current.delete("page");
    }

    if (newParams.page !== undefined) {
      if (newParams.page <= 1) {
        current.delete("page");
      } else {
        current.set("page", String(newParams.page));
      }
    }

    const searchStr = current.toString();
    const query = searchStr ? `?${searchStr}` : "";
    router.push(`${pathname}${query}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: searchInput });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  return (
    <div className="p-6 sm:p-10 space-y-8 max-w-7xl mx-auto w-full">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wider uppercase">
            <CreditCard className="w-4 h-4" />
            <span>Manajemen Transaksi Online (Track A)</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-ink mt-1">
            Riwayat Pembayaran
          </h1>
          <p className="text-xs sm:text-sm text-ink-subtle mt-0.5">
            Monitoring seluruh transaksi payment gateway, payment link, dan status verifikasi otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-canvas-border bg-white text-ink text-xs font-semibold hover:bg-canvas-cream transition shadow-xs disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-primary ${isRefreshing ? "animate-spin" : ""}`} />
          <span>Perbarui Data</span>
        </button>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Omzet Lunas */}
        <div className="p-5 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">Total Omzet Lunas</span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-serif text-emerald-950">
            {formatRupiah(metrics.totalRevenue)}
          </div>
          <p className="text-[11px] text-ink-muted">Akumulasi seluruh pembayaran berhasil</p>
        </div>

        {/* Transaksi Lunas */}
        <div className="p-5 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">Transaksi Lunas</span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-serif text-ink">
            {metrics.paidCount.toLocaleString("id-ID")}{" "}
            <span className="text-xs font-sans font-normal text-ink-subtle">transaksi</span>
          </div>
          <p className="text-[11px] text-ink-muted">Pesanan terkonfirmasi otomatis</p>
        </div>

        {/* Menunggu Pembayaran */}
        <div className="p-5 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">Menunggu Bayar</span>
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-serif text-ink">
            {metrics.pendingCount.toLocaleString("id-ID")}{" "}
            <span className="text-xs font-sans font-normal text-ink-subtle">transaksi</span>
          </div>
          <p className="text-[11px] text-ink-muted">Menunggu customer menyelesaikan pembayaran</p>
        </div>

        {/* Butuh Review */}
        <div className="p-5 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">Perlu Peninjauan</span>
            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-serif text-rose-600">
            {metrics.needsReviewCount.toLocaleString("id-ID")}{" "}
            <span className="text-xs font-sans font-normal text-ink-subtle">transaksi</span>
          </div>
          <p className="text-[11px] text-rose-600/80">Selisih nominal atau peringatan fraud</p>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white rounded-3xl p-6 border border-canvas-border shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari no. order, customer, email, ref ID..."
              className="w-full pl-10 pr-24 py-2.5 rounded-2xl border border-canvas-border text-xs bg-canvas-cream/30 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white transition"
            />
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-3" />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-[11px] font-semibold hover:bg-primary-pressed transition"
            >
              Cari
            </button>
          </form>

          {/* Quick Clear Search */}
          {currentSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                updateFilters({ search: "" });
              }}
              className="text-xs text-primary font-medium hover:underline self-start"
            >
              Reset Pencarian
            </button>
          )}
        </div>

        {/* Status Filter Tabs / Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-canvas-border/50 pt-3">
          <span className="text-ink-subtle text-[11px] font-semibold uppercase tracking-wider mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Status:
          </span>
          {STATUS_FILTERS.map((f) => {
            const isSelected = currentStatus === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => updateFilters({ status: f.key })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  isSelected
                    ? "bg-primary text-white shadow-xs"
                    : "bg-canvas-cream/50 text-ink-subtle hover:bg-canvas-cream hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Tabel Daftar Transaksi Pembayaran */}
      <div className="bg-white rounded-3xl border border-canvas-border shadow-xs overflow-hidden">
        {payments && payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas-cream/60 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Waktu Transaksi</th>
                  <th className="px-5 py-3.5">No. Pesanan</th>
                  <th className="px-5 py-3.5">Pelanggan</th>
                  <th className="px-5 py-3.5">Provider</th>
                  <th className="px-5 py-3.5">Metode Bayar</th>
                  <th className="px-5 py-3.5 text-right">Nominal</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border">
                {payments.map((payment: any) => {
                  const effectiveDate = payment.paid_at || payment.created_at;
                  return (
                    <tr key={payment.id} className="hover:bg-canvas-cream/20 transition">
                      {/* Tanggal */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-medium text-ink">{formatDate(effectiveDate)}</div>
                        <div className="text-[11px] text-ink-subtle">
                          {new Date(effectiveDate).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          WITA
                        </div>
                      </td>

                      {/* Nomor Pesanan */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${payment.order?.id}`}
                          className="font-mono font-semibold text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>{payment.order?.order_number || "-"}</span>
                          <ExternalLink className="w-3 h-3 text-primary/60" />
                        </Link>
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-ink">
                          {payment.order?.customer?.full_name || "Tanpa Nama"}
                        </div>
                        <div className="text-[11px] text-ink-subtle truncate max-w-[180px]">
                          {payment.order?.customer?.email || payment.order?.customer?.whatsapp_number || "-"}
                        </div>
                      </td>

                      {/* Provider */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="uppercase font-mono text-[11px] px-2 py-0.5 rounded-md bg-canvas-cream text-ink font-semibold border border-canvas-border">
                          {payment.provider}
                        </span>
                        <div className="text-[10px] text-ink-subtle font-mono truncate max-w-[140px] mt-0.5">
                          {payment.provider_payment_id}
                        </div>
                      </td>

                      {/* Metode Pembayaran */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-medium text-ink">
                          {payment.payment_method || "Online Gateway"}
                        </span>
                      </td>

                      {/* Nominal */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-ink text-sm">
                          {formatRupiah(payment.amount)}
                        </span>
                        <div className="text-[10px] text-ink-subtle uppercase">{payment.currency}</div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        {renderPaymentStatusBadge(payment.status)}
                        {payment.failure_reason && (
                          <div className="text-[10px] text-rose-600 max-w-[150px] truncate mt-0.5 mx-auto" title={payment.failure_reason}>
                            {payment.failure_reason}
                          </div>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${payment.order?.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-canvas-cream hover:bg-canvas-border/50 text-ink text-xs font-semibold transition"
                        >
                          <span>Lihat Order</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Empty State */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-canvas-cream mx-auto flex items-center justify-center text-ink-subtle">
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-semibold text-base text-ink">
              Tidak Ada Transaksi Pembayaran
            </h3>
            <p className="text-xs text-ink-subtle max-w-md mx-auto leading-relaxed">
              {currentSearch || currentStatus !== "all"
                ? "Tidak ada transaksi pembayaran yang cocok dengan filter atau kata kunci pencarian Anda. Coba atur ulang filter pencarian."
                : "Belum ada transaksi pembayaran online yang tercatat di sistem."}
            </p>
            {(currentSearch || currentStatus !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  updateFilters({ search: "", status: "all", page: 1 });
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
              >
                Reset Semua Filter
              </button>
            )}
          </div>
        )}

        {/* 5. Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-canvas-border bg-canvas-cream/20 flex items-center justify-between text-xs">
            <span className="text-ink-subtle">
              Menampilkan Halaman <strong className="text-ink">{currentPage}</strong> dari{" "}
              <strong className="text-ink">{totalPages}</strong> ({total} total transaksi)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateFilters({ page: currentPage - 1 })}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-canvas-border bg-white text-ink hover:bg-canvas-cream transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={() => updateFilters({ page: currentPage + 1 })}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-canvas-border bg-white text-ink hover:bg-canvas-cream transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
