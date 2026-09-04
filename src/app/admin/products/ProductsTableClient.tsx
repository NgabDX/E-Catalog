"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { ProductWithRelations } from "@/types";
import { toggleProductStatus } from "@/lib/actions/product";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah, cn } from "@/lib/utils";
import {
  Edit,
  Eye,
  CheckCircle2,
  XCircle,
  Search,
  Plus,
  SlidersHorizontal,
  AlertTriangle,
} from "lucide-react";
import { Category } from "@prisma/client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

interface ProductsTableClientProps {
  initialProducts: ProductWithRelations[];
  categories: Category[];
  total: number;
  page: number;
  totalPages: number;
}

export function ProductsTableClient({
  initialProducts,
  categories,
  total,
  page,
  totalPages,
}: ProductsTableClientProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState(initialProducts);

  const currentQ = searchParams.get("q") || "";
  const currentStatus = searchParams.get("status") || "all";
  const currentCategory = searchParams.get("categoryId") || "all";
  const currentLowStock = searchParams.get("lowStock") === "true";

  const [search, setSearch] = useState(currentQ);

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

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

  const handleToggleStatus = async (product: ProductWithRelations) => {
    const newStatus = !product.is_active;
    startTransition(async () => {
      const res = await toggleProductStatus(product.id, newStatus);
      if (res.success) {
        success(`Produk "${product.name}" sekarang ${newStatus ? "Aktif" : "Nonaktif"}`);
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, is_active: newStatus } : p))
        );
      } else {
        error(res.error || "Gagal mengubah status produk.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Filter and Action Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk / slug..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          </form>

          {/* Status Filter */}
          <select
            value={currentStatus}
            onChange={(e) => updateFilters({ status: e.target.value })}
            className="px-3 py-2 text-xs rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">Semua Status</option>
            <option value="active">Hanya Aktif</option>
            <option value="inactive">Hanya Nonaktif</option>
          </select>

          {/* Category Filter */}
          <select
            value={currentCategory}
            onChange={(e) => updateFilters({ categoryId: e.target.value })}
            className="px-3 py-2 text-xs rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Low Stock Toggle Filter */}
          <button
            type="button"
            onClick={() => updateFilters({ lowStock: currentLowStock ? null : "true" })}
            className={cn(
              "px-3 py-2 text-xs rounded-xl border transition inline-flex items-center gap-1.5 font-medium",
              currentLowStock
                ? "bg-amber-100 border-amber-300 text-amber-900 font-semibold shadow-xs"
                : "bg-white border-canvas-border text-ink hover:bg-canvas-cream"
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>{currentLowStock ? "Filter: Stok Menipis (Aktif)" : "Stok Menipis"}</span>
          </button>
        </div>

        {/* Add Product Button */}
        <Link
          href="/admin/products/new"
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Produk Baru</span>
        </Link>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-cream/70 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-3.5">Produk</th>
                <th className="px-6 py-3.5">Kategori</th>
                <th className="px-6 py-3.5">Varian & Harga</th>
                <th className="px-6 py-3.5">Total Stok</th>
                <th className="px-6 py-3.5">Status Publik</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {products.map((p) => {
                const primaryImage = p.images.find((img) => img.is_primary) || p.images[0];
                const activeVariants = p.variants.filter((v) => v.is_active);
                const minPrice = activeVariants.length > 0
                  ? Math.min(...activeVariants.map((v) => v.price))
                  : 0;
                const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);

                return (
                  <tr key={p.id} className="hover:bg-canvas-cream/30 transition">
                    {/* Info Produk */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-canvas-cream border border-canvas-border flex-shrink-0">
                          <Image
                            src={primaryImage?.url || "/images/placeholder/incense-placeholder.svg"}
                            alt={p.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-medium text-ink font-serif text-sm">
                            {p.name}
                          </div>
                          <div className="text-[11px] font-mono text-ink-subtle">
                            /produk/{p.slug}
                          </div>
                          {p.is_featured && (
                            <span className="inline-block mt-0.5 text-[10px] font-semibold text-primary">
                              ? Unggulan
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Kategori */}
                    <td className="px-6 py-4 text-ink-muted">
                      {p.category.name}
                    </td>

                    {/* Varian & Harga */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-primary">
                        Mulai {formatRupiah(minPrice)}
                      </div>
                      <div className="text-[11px] text-ink-subtle">
                        {p.variants.length} varian ukuran
                      </div>
                    </td>

                    {/* Total Stok */}
                    <td className="px-6 py-4 text-ink-muted font-medium">
                      <div className="space-y-1">
                        <div>
                          {totalStock > 0 ? (
                            <span>{totalStock} pcs</span>
                          ) : (
                            <span className="text-red-600 font-semibold">Habis (0)</span>
                          )}
                        </div>
                        {p.variants.some(
                          (v) =>
                            (v.low_stock_threshold ?? 0) > 0 &&
                            v.stock <= (v.low_stock_threshold ?? 0)
                        ) && (
                          <div>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                              Stok Menipis
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status & Soft Deactivate Toggle */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleStatus(p)}
                        disabled={isPending}
                        className="inline-flex items-center gap-1.5 focus:outline-none"
                      >
                        {p.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="w-3 h-3" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <XCircle className="w-3 h-3" /> Nonaktif
                          </span>
                        )}
                      </button>
                    </td>

                    {/* Aksi */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Preview button (selalu bisa preview walau nonaktif) */}
                        <Link
                          href={`/produk/${p.slug}?preview=admin`}
                          target="_blank"
                          className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-muted hover:text-ink transition"
                          title="Preview Halaman Produk"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>

                        {/* Edit button */}
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-muted hover:text-ink transition"
                          title="Edit Produk"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-ink-subtle">
                    Tidak ada produk yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
