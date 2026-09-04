import React from "react";
import { getPublicProducts } from "@/lib/actions/public";
import { getActiveCategories } from "@/lib/actions/category";
import { ProductGrid } from "@/components/product/ProductGrid";
import { FilterBar } from "@/components/product/FilterBar";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = {
  title: "Katalog Dupa Harum Abu Dingin - Koleksi Lengkap",
  description: "Jelajahi seluruh varian dupa harum abu dingin Bali Bagus. Cendana, gaharu, kemenyan, floral, dan herbal dengan harga transparan per ukuran.",
};

interface KatalogPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    stock?: "all" | "in_stock" | "out_of_stock";
    sort?: "newest" | "price_asc" | "price_desc" | "name_asc";
    page?: string;
  }>;
}

import { trackEvent } from "@/lib/actions/analytics";

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const resolvedParams = await searchParams;
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;

  // Track catalog_view secara non-blocking
  trackEvent({
    event_name: "catalog_view",
    metadata: {
      q: resolvedParams.q || null,
      category: resolvedParams.category || null,
      sort: resolvedParams.sort || null,
      page,
    },
  }).catch(() => {});

  const [categories, productData] = await Promise.all([
    getActiveCategories(),
    getPublicProducts({
      q: resolvedParams.q,
      category: resolvedParams.category,
      stock: resolvedParams.stock,
      sort: resolvedParams.sort,
      page,
      limit: 12,
    }),
  ]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Katalog Dupa" }]} />

      <div className="space-y-1">
        <h1 className="text-3xl font-serif text-ink">Katalog Dupa Harum</h1>
        <p className="text-xs sm:text-sm text-ink-muted">
          Pilih dupa favorit Anda dengan teknologi abu dingin. Harga transparan per ukuran isi.
        </p>
      </div>

      {/* Filter & Search */}
      <FilterBar categories={categories} />

      {/* Product Grid / Empty State */}
      {productData.products.length > 0 ? (
        <>
          <ProductGrid products={productData.products} />
          <Pagination
            currentPage={productData.page}
            totalPages={productData.totalPages}
          />
        </>
      ) : (
        <EmptyState
          title="Tidak Ada Dupa yang Cocok"
          description="Coba ubah kata kunci pencarian atau reset filter untuk melihat dupa lainnya."
          actionText="Reset Pencarian"
          actionHref="/katalog"
        />
      )}
    </div>
  );
}
