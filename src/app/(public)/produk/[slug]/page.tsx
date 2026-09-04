import React from "react";
import { notFound } from "next/navigation";
import { getPublicProductBySlug, getRelatedProducts } from "@/lib/actions/public";
import { getAppSetting } from "@/lib/actions/settings";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductGrid } from "@/components/product/ProductGrid";
import { DetailClient } from "./DetailClient";
import { AlertTriangle } from "lucide-react";
import { Metadata } from "next";

interface ProductDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    preview?: string;
  }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await searchParams;
  const isAdminPreview = preview === "admin";

  const product = await getPublicProductBySlug(slug, isAdminPreview);

  if (!product) {
    return {
      title: "Produk Tidak Ditemukan - Bali Bagus",
    };
  }

  // Daftar nama varian aktif
  const variantNames = product.variants
    .filter((v) => v.is_active)
    .map((v) => v.name)
    .join(", ");

  return {
    title: `${product.name} - Dupa Harum Abu Dingin`,
    description: `Beli ${product.name} dengan aroma ${product.category.name}. Tersedia varian: ${variantNames || "pilihan kemasan"}. Pesan mudah via WhatsApp.`,
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const isAdminPreview = preview === "admin";

  const [product, rawWa] = await Promise.all([
    getPublicProductBySlug(slug, isAdminPreview),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
  ]);

  if (!product) {
    notFound();
  }

  if (product.is_active && !isAdminPreview) {
    trackAnalyticsEvent({
      event_name: "product_view",
      product_id: product.id,
      metadata: {
        slug: product.slug,
        name: product.name,
        category: product.category.name,
      },
    }).catch(() => {});
  }

  const relatedProducts = await getRelatedProducts(product.category_id, product.id, 4);

  return (
    <div className="space-y-12 pb-16">
      {/* Banner Khusus Preview Admin */}
      {!product.is_active && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-800 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span><strong>Mode Preview Admin:</strong> Produk ini berstatus NONAKTIF dan tidak dapat diakses oleh pengunjung umum.</span>
        </div>
      )}

      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: "Katalog", href: "/katalog" },
          { label: product.category.name, href: `/katalog?category=${product.category.slug}` },
          { label: product.name },
        ]}
      />

      {/* Main Interactive Product Detail */}
      <DetailClient product={product} whatsappNumber={rawWa} />

      {/* Produk Terkait / Rekomendasi Kategori Sama */}
      {relatedProducts.length > 0 && (
        <div className="space-y-6 pt-12 border-t border-canvas-border">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              Koleksi Serupa
            </span>
            <h2 className="text-2xl font-serif text-ink">
              Dupa Aroma {product.category.name} Lainnya
            </h2>
          </div>
          <ProductGrid products={relatedProducts} />
        </div>
      )}
    </div>
  );
}
