"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Download,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { ReportsSummaryResult } from "@/types/fase4";
import { formatRupiah } from "@/lib/utils";
import { generateOrdersCsvReport } from "@/lib/actions/reports";
import { useToast } from "@/components/ui/Toast";

interface ReportsClientProps {
  initialReport: ReportsSummaryResult;
}

const PRESETS = [
  { label: "7 Hari Terakhir", days: 7 },
  { label: "30 Hari Terakhir", days: 30 },
  { label: "90 Hari Terakhir", days: 90 },
];

export function ReportsClient({ initialReport }: ReportsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { success, error } = useToast();
  const [isExporting, startExportTransition] = useTransition();

  const startDateParam = searchParams.get("start_date") || "";
  const endDateParam = searchParams.get("end_date") || "";

  const [startDate, setStartDate] = useState(startDateParam);
  const [endDate, setEndDate] = useState(endDateParam);

  const applyDateFilter = (start?: string, end?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (start) {
      params.set("start_date", start);
    } else {
      params.delete("start_date");
    }
    if (end) {
      params.set("end_date", end);
    } else {
      params.delete("end_date");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePresetClick = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);

    const startStr = start.toISOString().split("T")[0];
    const endStr = end.toISOString().split("T")[0];

    setStartDate(startStr);
    setEndDate(endStr);
    applyDateFilter(startStr, endStr);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyDateFilter(startDate || undefined, endDate || undefined);
  };

  const handleResetFilter = () => {
    setStartDate("");
    setEndDate("");
    applyDateFilter(undefined, undefined);
  };

  const handleExportCsv = () => {
    startExportTransition(async () => {
      try {
        const csvString = await generateOrdersCsvReport({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });

        const filename = `laporan-pesanan-${startDate || "all"}-sd-${endDate || "sekarang"}.csv`;
        const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        success("Laporan penjualan berhasil diunduh dalam format CSV.");
      } catch (err: unknown) {
        error("Gagal mengekspor laporan CSV.");
      }
    });
  };

  const {
    totalOrders,
    validOrdersCount,
    cancelledOrdersCount,
    totalRevenue,
    averageOrderValue,
    statusDistribution,
    topProducts,
    topVariants,
    topCustomers,
  } = initialReport;

  return (
    <div className="space-y-8">
      {/* Filter and Action Bar */}
      <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wider mr-1">
            Periode:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.days}
              type="button"
              onClick={() => handlePresetClick(p.days)}
              className="px-3 py-1.5 rounded-xl border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-cream hover:border-primary/30 transition"
            >
              {p.label}
            </button>
          ))}
          {(startDateParam || endDateParam) && (
            <button
              type="button"
              onClick={handleResetFilter}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-canvas-cream transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Semua Waktu</span>
            </button>
          )}
        </div>

        {/* Custom Date & CSV Export */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary text-ink"
              aria-label="Tanggal Mulai"
            />
            <span className="text-ink-subtle">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary text-ink"
              aria-label="Tanggal Selesai"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-ink text-white font-medium hover:bg-ink-muted transition shadow-xs"
            >
              Filter
            </button>
          </form>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? "Mengekspor..." : "Ekspor CSV"}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-2xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Omzet Bersih
            </span>
            <div className="w-8 h-8 rounded-xl bg-sage-soft text-sage flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-serif font-bold text-ink">
            {formatRupiah(totalRevenue)}
          </div>
          <p className="text-[11px] text-ink-subtle">
            Tidak menghitung pesanan yang dibatalkan
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Pesanan</span>
            <div className="w-8 h-8 rounded-xl bg-canvas-cream text-primary flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-serif font-bold text-ink">{totalOrders}</div>
          <p className="text-[11px] text-ink-subtle">
            {validOrdersCount} valid &bull; {cancelledOrdersCount} dibatalkan
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Rata-rata Pesanan (AOV)
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-serif font-bold text-ink">
            {formatRupiah(averageOrderValue)}
          </div>
          <p className="text-[11px] text-ink-subtle">Per pesanan terverifikasi</p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-semibold uppercase tracking-wider">Pesanan Sukses</span>
            <div className="w-8 h-8 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-serif font-bold text-ink">
            {validOrdersCount} pesanan
          </div>
          <p className="text-[11px] text-ink-subtle">Status Lunas, Diproses, Dikirim, Selesai</p>
        </div>
      </div>

      {/* Status Breakdown Bar */}
      <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
          Distribusi Status Pesanan
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(statusDistribution).map(([status, count]) => {
            const configMap: Record<string, { label: string; bg: string; text: string }> = {
              pending: { label: "Menunggu", bg: "bg-amber-50", text: "text-amber-800" },
              paid: { label: "Lunas", bg: "bg-blue-50", text: "text-blue-800" },
              processing: { label: "Diproses", bg: "bg-purple-50", text: "text-purple-800" },
              shipped: { label: "Dikirim", bg: "bg-indigo-50", text: "text-indigo-800" },
              completed: { label: "Selesai", bg: "bg-green-50", text: "text-green-800" },
              cancelled: { label: "Batal", bg: "bg-red-50", text: "text-red-800" },
            };
            const c = configMap[status] || {
              label: status,
              bg: "bg-canvas-cream",
              text: "text-ink",
            };

            return (
              <div key={status} className={`p-4 rounded-2xl ${c.bg} space-y-1`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wider ${c.text}`}>
                  {c.label}
                </div>
                <div className="text-xl font-bold font-serif text-ink">{count}</div>
                <div className="text-[10px] text-ink-subtle">pesanan</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tables Section: Top Products, Top Variants, Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Selling Products */}
        <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold font-serif text-ink flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              Produk Dupa Terlaris
            </h3>
            <span className="text-[11px] text-ink-subtle">Top 5</span>
          </div>

          {topProducts.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-subtle">
              Belum ada data penjualan dupa pada periode ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-canvas-border text-[11px] font-semibold text-ink-subtle uppercase">
                    <th className="pb-3 w-8">#</th>
                    <th className="pb-3">Nama Produk</th>
                    <th className="pb-3 text-right">Terjual</th>
                    <th className="pb-3 text-right">Total Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border/50">
                  {topProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-canvas-cream/30">
                      <td className="py-3 font-semibold text-ink-subtle">{idx + 1}</td>
                      <td className="py-3 font-medium text-ink">{p.product_name}</td>
                      <td className="py-3 text-right font-semibold text-ink">
                        {p.total_quantity} pcs
                      </td>
                      <td className="py-3 text-right text-primary font-semibold">
                        {formatRupiah(p.total_sales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Variants */}
        <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold font-serif text-ink flex items-center gap-2">
              <Package className="w-4 h-4 text-sage" />
              Varian Ukuran Terlaris
            </h3>
            <span className="text-[11px] text-ink-subtle">Top 5</span>
          </div>

          {topVariants.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-subtle">
              Belum ada data varian terjual pada periode ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-canvas-border text-[11px] font-semibold text-ink-subtle uppercase">
                    <th className="pb-3 w-8">#</th>
                    <th className="pb-3">Produk & Varian</th>
                    <th className="pb-3 text-right">Terjual</th>
                    <th className="pb-3 text-right">Total Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border/50">
                  {topVariants.map((v, idx) => (
                    <tr key={idx} className="hover:bg-canvas-cream/30">
                      <td className="py-3 font-semibold text-ink-subtle">{idx + 1}</td>
                      <td className="py-3">
                        <div className="font-medium text-ink">{v.product_name}</div>
                        <div className="text-[10px] text-ink-subtle">Ukuran: {v.variant_name}</div>
                      </td>
                      <td className="py-3 text-right font-semibold text-ink">
                        {v.total_quantity} pcs
                      </td>
                      <td className="py-3 text-right text-sage font-semibold">
                        {formatRupiah(v.total_sales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Top Loyal Customers */}
      <div className="p-6 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold font-serif text-ink flex items-center gap-2">
            <Users className="w-4 h-4 text-ink" />
            Pelanggan Paling Loyal
          </h3>
          <span className="text-[11px] text-ink-subtle">Top 5 Berdasarkan Total Belanja</span>
        </div>

        {topCustomers.length === 0 ? (
          <div className="py-8 text-center text-xs text-ink-subtle">
            Belum ada transaksi pelanggan terverifikasi pada periode ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-canvas-border text-[11px] font-semibold text-ink-subtle uppercase">
                  <th className="pb-3 w-8">#</th>
                  <th className="pb-3">Nama Pelanggan</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3 text-right">Frekuensi Pesanan</th>
                  <th className="pb-3 text-right">Total Belanja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border/50">
                {topCustomers.map((c, idx) => (
                  <tr key={c.customer_id} className="hover:bg-canvas-cream/30">
                    <td className="py-3 font-semibold text-ink-subtle">{idx + 1}</td>
                    <td className="py-3 font-medium text-ink">{c.name}</td>
                    <td className="py-3 text-ink-subtle">{c.email}</td>
                    <td className="py-3 text-right font-semibold text-ink">
                      {c.orders_count} kali
                    </td>
                    <td className="py-3 text-right text-primary font-semibold">
                      {formatRupiah(c.total_spent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
