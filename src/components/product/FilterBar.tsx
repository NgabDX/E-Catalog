"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { Category } from "@prisma/client";

interface FilterBarProps {
  categories: Category[];
}

export function FilterBar({ categories }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") || "";
  const currentCategory = searchParams.get("category") || "all";
  const currentStock = searchParams.get("stock") || "all";
  const currentSort = searchParams.get("sort") || "newest";

  const [searchTerm, setSearchTerm] = useState(currentQ);

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    // Reset pagination saat filter diubah
    params.delete("page");

    Object.entries(newParams).forEach(([key, value]) => {
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ q: searchTerm.trim() || null });
  };

  const handleReset = () => {
    setSearchTerm("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const hasActiveFilters =
    Boolean(currentQ) ||
    currentCategory !== "all" ||
    currentStock !== "all" ||
    currentSort !== "newest";

  return (
    <div className="flex flex-col gap-4 mb-8 bg-white p-4 sm:p-5 rounded-2xl border border-canvas-border shadow-xs">
      {/* Search Input Bar */}
      <form onSubmit={handleSearchSubmit} className="relative flex-1">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari aroma dupa, nama produk, atau kata kunci..."
          className="w-full pl-10 pr-24 py-2.5 rounded-xl border border-canvas-border bg-canvas-cream/50 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition"
        />
        <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-pressed transition"
        >
          Cari
        </button>
      </form>

      {/* Filter Options Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-canvas-border/50">
        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Kategori */}
          <select
            value={currentCategory}
            onChange={(e) => updateFilters({ category: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-canvas-border bg-white text-xs font-medium text-ink focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Filter Status Stok */}
          <select
            value={currentStock}
            onChange={(e) => updateFilters({ stock: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-canvas-border bg-white text-xs font-medium text-ink focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">Semua Status Stok</option>
            <option value="in_stock">Hanya Tersedia</option>
            <option value="out_of_stock">Stok Habis</option>
          </select>
        </div>

        {/* Sorting & Reset */}
        <div className="flex items-center gap-2">
          <select
            value={currentSort}
            onChange={(e) => updateFilters({ sort: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-canvas-border bg-white text-xs font-medium text-ink focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga: Rendah ke Tinggi</option>
            <option value="price_desc">Harga: Tinggi ke Rendah</option>
            <option value="name_asc">Nama: A - Z</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-subtle hover:text-red-600 hover:bg-red-50 transition"
              title="Reset Semua Filter"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
