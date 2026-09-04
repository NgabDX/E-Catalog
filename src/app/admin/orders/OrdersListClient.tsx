"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { formatRupiah } from "@/lib/utils";
import { PaginatedAdminOrdersResult } from "@/types/fase3";
import {
  Search,
  Plus,
  Eye,
  Edit,
  RotateCcw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  ArrowUpDown,
  ShoppingBag,
  X,
} from "lucide-react";

interface OrdersListClientProps {
  initialResult: PaginatedAdminOrdersResult;
  currentFilters: {
    q?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: "newest" | "oldest" | "total_high" | "total_low";
    page?: string;
  };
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
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${color}`}
    >
      {label}
    </span>
  );
}

export function OrdersListClient({ initialResult, currentFilters }: OrdersListClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(currentFilters.q || "");
  const [startDate, setStartDate] = useState(currentFilters.startDate || "");
  const [endDate, setEndDate] = useState(currentFilters.endDate || "");

  const currentStatus = currentFilters.status || "all";
  const currentSort = currentFilters.sortBy || "newest";
  const currentPage = initialResult.page;
  const totalPages = initialResult.totalPages;

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    // Setiap kali filter berubah (selain pindah halaman), reset ke halaman 1
    if (!newParams.page) {
      params.delete("page");
    }

    Object.entries(newParams).forEach(([k, v]) => {
      if (!v || v === "all") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ q: search.trim() || null });
  };

  const handleClearSearch = () => {
    setSearch("");
    updateFilters({ q: null });
  };

  const handleDateFilterApply = () => {
    updateFilters({
      startDate: startDate || null,
      endDate: endDate || null,
    });
  };

  const handleClearDateFilter = () => {
    setStartDate("");
    setEndDate("");
    updateFilters({
      startDate: null,
      endDate: null,
    });
  };

  const handleResetFilters = () => {
    setSearch("");
    setStartDate("");
    setEndDate("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const hasActiveFilters = Boolean(
    currentFilters.q ||
      (currentFilters.status && currentFilters.status !== "all") ||
      currentFilters.startDate ||
      currentFilters.endDate ||
      (currentFilters.sortBy && currentFilters.sortBy !== "newest")
  );

  return (
    <div className="space-y-6">
      {/* Top Filter & Action Bar */}
      <div className="bg-white rounded-3xl p-5 border border-canvas-border shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search bar multi-field */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-lg">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor pesanan, nama customer, email, WhatsApp..."
              className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary bg-canvas-cream/30 text-ink"
            />
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink transition"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* New Order Button */}
          <Link
            href="/admin/orders/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Pesanan Baru</span>
          </Link>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-canvas-border text-xs">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-ink-subtle" />
            <select
              value={currentStatus}
              onChange={(e) => updateFilters({ status: e.target.value })}
              className="px-3 py-1.5 rounded-xl border border-canvas-border bg-white text-ink text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu Konfirmasi (Pending)</option>
              <option value="paid">Pembayaran Dikonfirmasi (Paid)</option>
              <option value="processing">Sedang Diproses (Processing)</option>
              <option value="shipped">Dikirim (Shipped)</option>
              <option value="completed">Selesai (Completed)</option>
              <option value="cancelled">Dibatalkan (Cancelled)</option>
            </select>
          </div>

          {/* Date Range Filters */}
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-ink-subtle" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Tanggal Mulai"
              className="px-2.5 py-1.5 rounded-xl border border-canvas-border bg-white text-ink text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-ink-subtle text-[11px]">s.d.</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="Tanggal Selesai"
              className="px-2.5 py-1.5 rounded-xl border border-canvas-border bg-white text-ink text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {(startDate !== (currentFilters.startDate || "") ||
              endDate !== (currentFilters.endDate || "")) && (
              <button
                type="button"
                onClick={handleDateFilterApply}
                className="px-3 py-1.5 rounded-xl bg-ink text-white text-[11px] font-medium hover:bg-ink/80 transition"
              >
                Terapkan
              </button>
            )}
            {(currentFilters.startDate || currentFilters.endDate) && (
              <button
                type="button"
                onClick={handleClearDateFilter}
                className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-subtle hover:text-ink transition"
                title="Hapus filter tanggal"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort Filter */}
          <div className="flex items-center gap-1.5 sm:ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-ink-subtle" />
            <select
              value={currentSort}
              onChange={(e) => updateFilters({ sortBy: e.target.value })}
              className="px-3 py-1.5 rounded-xl border border-canvas-border bg-white text-ink text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="total_high">Total Tertinggi</option>
              <option value="total_low">Total Terendah</option>
            </select>
          </div>

          {/* Reset All Filters Button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs hover:bg-red-100 transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-cream/70 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4">Nomor Pesanan</th>
                <th className="px-6 py-4">Tanggal</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Total</th>
                <th className="px-6 py-4">Sumber (Source)</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {initialResult.orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-canvas-cream/30 transition">
                  {/* 1. Nomor Pesanan */}
                  <td className="px-6 py-4 font-mono font-bold text-ink">
                    <Link
                      href={`/admin/orders/${ord.id}`}
                      className="hover:text-primary transition underline decoration-dotted"
                      title="Lihat detail pesanan"
                    >
                      {ord.order_number}
                    </Link>
                  </td>

                  {/* 2. Tanggal */}
                  <td className="px-6 py-4 text-ink-subtle">
                    <div className="font-medium text-ink">
                      {new Date(ord.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <div className="text-[10px]">
                      {new Date(ord.created_at).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </div>
                  </td>

                  {/* 3. Customer */}
                  <td className="px-6 py-4">
                    <div className="font-semibold text-ink">{ord.customer?.full_name || "-"}</div>
                    <div className="text-[11px] text-ink-subtle">
                      {ord.customer?.whatsapp_number || ord.customer?.email || "-"}
                    </div>
                  </td>

                  {/* 4. Status */}
                  <td className="px-6 py-4">
                    <OrderStatusBadge status={ord.status} />
                  </td>

                  {/* 5. Total */}
                  <td className="px-6 py-4 font-semibold text-primary sm:text-sm">
                    {formatRupiah(ord.total)}
                  </td>

                  {/* 6. Source jika ada */}
                  <td className="px-6 py-4">
                    {renderSourceBadge(ord.source)}
                  </td>

                  {/* 7. Aksi Lihat Detail & Edit */}
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      {ord.status === "pending" && (
                        <Link
                          href={`/admin/orders/${ord.id}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-medium hover:bg-amber-100 transition"
                          title="Edit rincian item & alamat pesanan pending"
                        >
                          <Edit className="w-3 h-3" />
                          <span>Edit</span>
                        </Link>
                      )}
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink text-xs font-medium transition"
                        title="Lihat detail pesanan lengkap"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Lihat Detail</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}

              {/* Empty State */}
              {initialResult.orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-canvas-cream flex items-center justify-center text-ink-subtle">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <div className="font-serif text-lg font-bold text-ink">
                        {hasActiveFilters ? "Tidak Ada Pesanan Ditemukan" : "Belum Ada Pesanan"}
                      </div>
                      <p className="text-xs text-ink-muted">
                        {hasActiveFilters
                          ? "Tidak ada data pesanan yang cocok dengan kriteria filter atau pencarian Anda. Coba sesuaikan kata kunci atau rentang tanggal."
                          : "Belum ada pesanan yang masuk ke toko. Pesanan baru dapat dicatat melalui tombol Buat Pesanan Baru."}
                      </p>
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="px-4 py-2 rounded-pill bg-primary text-white text-xs font-medium hover:bg-primary-pressed transition shadow-xs"
                        >
                          Reset Semua Filter
                        </button>
                      ) : (
                        <Link
                          href="/admin/orders/new"
                          className="px-4 py-2 rounded-pill bg-primary text-white text-xs font-medium hover:bg-primary-pressed transition shadow-xs"
                        >
                          Buat Pesanan Pertama
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {initialResult.total > 0 && (
          <div className="px-6 py-4 border-t border-canvas-border bg-canvas-cream/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
            <div>
              Menampilkan{" "}
              <strong className="text-ink">
                {(currentPage - 1) * initialResult.limit + 1}
              </strong>{" "}
              -{" "}
              <strong className="text-ink">
                {Math.min(currentPage * initialResult.limit, initialResult.total)}
              </strong>{" "}
              dari <strong className="text-ink">{initialResult.total}</strong> total pesanan
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1 || isPending}
                onClick={() => updateFilters({ page: String(currentPage - 1) })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-canvas-border bg-white hover:bg-canvas-cream text-ink disabled:opacity-40 transition shadow-2xs"
                title="Halaman sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>

              <span className="px-2 font-medium text-ink">
                Halaman {currentPage} dari {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages || isPending}
                onClick={() => updateFilters({ page: String(currentPage + 1) })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-canvas-border bg-white hover:bg-canvas-cream text-ink disabled:opacity-40 transition shadow-2xs"
                title="Halaman berikutnya"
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
