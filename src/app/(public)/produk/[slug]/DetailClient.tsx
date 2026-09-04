"use client";

import React, { useState } from "react";
import { ProductWithRelations } from "@/types";
import { ImageGallery } from "@/components/product/ImageGallery";
import { VariantSelector, VariantItem } from "@/components/product/VariantSelector";
import { ChatButton } from "@/components/product/ChatButton";
import { StickyChatMobile } from "@/components/product/StickyChatMobile";
import { CategoryBadge, FeaturedBadge, StockBadge } from "@/components/ui/Badges";
import { formatRupiah } from "@/lib/utils";
import { ShieldCheck, Wind, Sparkles, Flame, Clock } from "lucide-react";

interface DetailClientProps {
  product: ProductWithRelations;
  whatsappNumber: string;
}

export function DetailClient({ product, whatsappNumber }: DetailClientProps) {
  const activeVariants = product.variants.filter((v) => v.is_active);
  const initialVariant = activeVariants[0] || null;

  const [selectedVariant, setSelectedVariant] = useState<VariantItem | null>(initialVariant);

  const isOutOfStock = selectedVariant ? selectedVariant.stock <= 0 : false;
  const currentPrice = selectedVariant ? selectedVariant.price : 0;
  const totalStock = activeVariants.reduce((sum, v) => sum + v.stock, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Kolom Galeri Gambar */}
      <div className="lg:col-span-6">
        <ImageGallery images={product.images} productName={product.name} />
      </div>

      {/* Kolom Detail & Pembelian */}
      <div className="lg:col-span-6 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge>{product.category.name}</CategoryBadge>
            {product.is_featured && <FeaturedBadge />}
            <StockBadge stock={selectedVariant ? selectedVariant.stock : totalStock} />
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-light text-ink tracking-tight">
            {product.name}
          </h1>

          {/* Sensory burn time & abu dingin indicator */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-canvas-cream text-shade-60 text-[11px] font-medium border border-canvas-border">
              <Clock className="w-3.5 h-3.5 text-primary" />
              Durasi Bakar &plusmn; 60-90 Menit
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-sage-soft text-sage text-[11px] font-medium border border-sage-10">
              <ShieldCheck className="w-3.5 h-3.5" />
              Abu Dingin &bull; Asap Halus
            </span>
          </div>

          {/* Display Harga Utama */}
          <div className="pt-3">
            <span className="text-xs text-ink-subtle block mb-1">
              {selectedVariant ? `Harga untuk varian ${selectedVariant.name}:` : "Harga Mulai:"}
            </span>
            <span className="text-3xl sm:text-4xl font-semibold text-primary">
              {formatRupiah(currentPrice)}
            </span>
          </div>
        </div>

        {/* Variant Selector */}
        {activeVariants.length > 0 && (
          <div className="pt-4 border-t border-canvas-border">
            <VariantSelector
              variants={product.variants}
              selectedVariantId={selectedVariant?.id || null}
              onSelect={(v) => setSelectedVariant(v)}
            />
          </div>
        )}

        {/* CTA Button Desktop (Pill Shape) */}
        <div className="pt-2 hidden md:block space-y-2">
          <ChatButton
            productName={product.name}
            variantName={selectedVariant?.name || null}
            price={selectedVariant?.price || null}
            isOutOfStock={isOutOfStock}
            phoneNumber={whatsappNumber}
            size="lg"
            className="w-full"
          />
          <p className="text-[11px] text-ink-subtle text-center">
            Pemesanan langsung terhubung ke WhatsApp dengan rincian produk otomatis.
          </p>
        </div>

        {/* aroma-profile-widget as in Catalog_Dupa_Design.md */}
        {(product.top_note || product.middle_note || product.base_note) && (
          <div className="p-5 rounded-2xl bg-canvas-surface border border-canvas-border space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-primary" /> Profil Piramida Aroma Dupa
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {product.top_note && (
                <div className="bg-white/70 p-2.5 rounded-xl border border-canvas-border/50">
                  <span className="text-ink-subtle text-[10px] uppercase font-semibold block">Top Note</span>
                  <span className="font-medium text-ink">{product.top_note}</span>
                </div>
              )}
              {product.middle_note && (
                <div className="bg-white/70 p-2.5 rounded-xl border border-canvas-border/50">
                  <span className="text-ink-subtle text-[10px] uppercase font-semibold block">Middle Note</span>
                  <span className="font-medium text-ink">{product.middle_note}</span>
                </div>
              )}
              {product.base_note && (
                <div className="bg-white/70 p-2.5 rounded-xl border border-canvas-border/50">
                  <span className="text-ink-subtle text-[10px] uppercase font-semibold block">Base Note</span>
                  <span className="font-medium text-ink">{product.base_note}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Deskripsi Produk */}
        <div className="space-y-2 pt-2 border-t border-canvas-border">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
            Tentang Dupa Ini
          </h3>
          <div className="text-sm text-ink-muted leading-relaxed whitespace-pre-line font-light">
            {product.description}
          </div>
        </div>

        {/* Saran Penggunaan */}
        {product.usage_suggestion && (
          <div className="space-y-2 pt-2 border-t border-canvas-border">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Saran Momen Penggunaan
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed font-light">
              {product.usage_suggestion}
            </p>
          </div>
        )}

        {/* Badge Abu Dingin Guarantee */}
        <div className="p-4 rounded-2xl bg-sand-10 border border-shade-30 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <p className="text-xs text-ink leading-relaxed">
            <strong className="font-semibold">Garansi Formula Abu Dingin:</strong> Abu dupa ini tidak panas saat jatuh dan bersentuhan dengan kulit maupun lantai, sehingga ibadah dan aromaterapi Anda senantiasa aman dan khusyuk.
          </p>
        </div>
      </div>

      {/* Sticky Chat Bar untuk Mobile */}
      <StickyChatMobile
        productName={product.name}
        variantName={selectedVariant?.name || null}
        price={selectedVariant?.price || null}
        isOutOfStock={isOutOfStock}
        phoneNumber={whatsappNumber}
      />
    </div>
  );
}
