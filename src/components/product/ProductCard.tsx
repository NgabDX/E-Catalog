import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ProductWithRelations } from "@/types";
import { CategoryBadge, FeaturedBadge, StockBadge } from "../ui/Badges";
import { PriceText } from "../ui/PriceText";
import { ArrowRight } from "lucide-react";

interface ProductCardProps {
  product: ProductWithRelations;
}

export function ProductCard({ product }: ProductCardProps) {
  // Hitung harga terendah dari varian aktif yang harganya > 0
  const activeVariants = product.variants.filter((v) => v.is_active && v.price > 0);
  const minPrice = activeVariants.length > 0
    ? Math.min(...activeVariants.map((v) => v.price))
    : 0;

  // Hitung total stok dari varian aktif
  const totalStock = activeVariants.reduce((sum, v) => sum + v.stock, 0);

  // Cari gambar primary atau gambar pertama
  const primaryImage = product.images.find((img) => img.is_primary) || product.images[0];
  const imageUrl = primaryImage?.url || "/images/placeholder/incense-placeholder.svg";

  return (
    <Link
      href={`/produk/${product.slug}`}
      className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-canvas-border hover:border-shade-40 transition shadow-xs hover:shadow-md"
    >
      {/* Container Gambar */}
      <div className="relative aspect-square w-full bg-canvas-cream overflow-hidden">
        <Image
          src={imageUrl}
          alt={primaryImage?.alt_text || product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />

        {/* Badges Overlay */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {product.is_featured && <FeaturedBadge />}
        </div>
      </div>

      {/* Konten Card */}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between gap-1 mb-1.5">
          <CategoryBadge>{product.category.name}</CategoryBadge>
          <StockBadge stock={totalStock} />
        </div>

        <h3 className="font-serif font-medium text-base text-ink line-clamp-1 group-hover:text-primary transition mb-1">
          {product.name}
        </h3>

        {product.short_description && (
          <p className="text-xs text-ink-subtle line-clamp-2 mb-3">
            {product.short_description}
          </p>
        )}

        <div className="mt-auto pt-2.5 border-t border-canvas-border/60 flex items-center justify-between">
          <PriceText price={minPrice} prefix="Mulai dari" className="text-xs font-semibold text-ink" />
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted group-hover:text-primary transition">
            <span>Lihat Varian</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
