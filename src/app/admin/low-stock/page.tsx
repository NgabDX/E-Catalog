import React from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { verifyAdminSession } from "@/lib/actions/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getLowStockVariantsList } from "@/lib/actions/settings";
import {
  AlertTriangle,
  Package,
  ExternalLink,
  CheckCircle2,
  SlidersHorizontal,
  ArrowLeft,
} from "lucide-react";

export const metadata = {
  title: "Peringatan Stok Menipis | Bali Bagus Admin",
  description: "Daftar varian dupa yang stoknya berada pada atau di bawah ambang batas minimum.",
};

export default async function AdminLowStockPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const lowStockVariants = await getLowStockVariantsList();

  return (
    <div>
      <AdminHeader
        title="Peringatan Stok Menipis"
        description="Pantau varian dupa yang menyentuh batas minimum stok untuk mencegah kekosongan inventaris."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-8 max-w-6xl space-y-6">
        {/* Navigation & Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Katalog Produk</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>{lowStockVariants.length} Varian Perlu Restock</span>
            </span>
          </div>
        </div>

        {/* Content Table / Empty State */}
        {lowStockVariants.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white border border-canvas-border text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-sage-soft text-sage flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-ink">Inventaris Aman</h3>
            <p className="text-xs text-ink-muted max-w-md mx-auto leading-relaxed">
              Tidak ada varian dupa yang berada di bawah ambang batas minimum stok. Seluruh inventaris produk aktif terpantau aman.
            </p>
            <div className="pt-2">
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Lihat Semua Produk</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-canvas-border shadow-xs overflow-hidden">
            <div className="p-5 border-b border-canvas-border bg-canvas-cream/30 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Daftar Varian Dupa Menipis</span>
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Varian dengan stok &le; ambang batas minimum yang telah dikonfigurasi.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-canvas-cream/50 text-ink-subtle font-semibold border-b border-canvas-border uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Produk & Varian</th>
                    <th className="py-3 px-5">SKU</th>
                    <th className="py-3 px-5 text-center">Stok Saat Ini</th>
                    <th className="py-3 px-5 text-center">Batas Minimum</th>
                    <th className="py-3 px-5 text-center">Status</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {lowStockVariants.map((item) => {
                    const isOut = item.stock === 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-4 px-5">
                          <div className="font-semibold text-ink text-sm font-serif">
                            {item.product_name}
                          </div>
                          <div className="text-xs text-ink-subtle mt-0.5">
                            Ukuran: <span className="font-medium text-ink">{item.variant_name}</span>
                          </div>
                        </td>

                        <td className="py-4 px-5 font-mono text-xs text-ink-muted">
                          {item.sku || <span className="text-slate-400">-</span>}
                        </td>

                        <td className="py-4 px-5 text-center">
                          <span
                            className={`font-bold text-sm ${
                              isOut ? "text-red-700" : "text-amber-700"
                            }`}
                          >
                            {item.stock} pcs
                          </span>
                        </td>

                        <td className="py-4 px-5 text-center text-xs text-ink-muted font-medium">
                          {item.threshold} pcs
                        </td>

                        <td className="py-4 px-5 text-center">
                          {isOut ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200 text-[10px] font-semibold">
                              Stok Habis
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                              Stok Menipis
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 text-right">
                          <Link
                            href={`/admin/products/${item.product_id}/edit`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-2xs"
                          >
                            <span>Edit Stok</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
