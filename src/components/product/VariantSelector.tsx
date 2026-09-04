"use client";

import React from "react";
import { formatRupiah, cn } from "@/lib/utils";

export interface VariantItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
}

interface VariantSelectorProps {
  variants: VariantItem[];
  selectedVariantId: string | null;
  onSelect: (variant: VariantItem) => void;
}

export function VariantSelector({
  variants,
  selectedVariantId,
  onSelect,
}: VariantSelectorProps) {
  const activeVariants = variants.filter((v) => v.is_active);

  if (activeVariants.length === 0) {
    return (
      <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
        Belum ada varian ukuran yang aktif untuk produk ini.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Pilih Ukuran / Varian:
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {activeVariants.map((variant) => {
          const isSelected = selectedVariantId === variant.id;
          const isOutOfStock = variant.stock <= 0;

          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelect(variant)}
              className={cn(
                "relative flex flex-col p-3 rounded-xl border text-left transition",
                isSelected
                  ? "border-primary bg-primary-soft/30 ring-1 ring-primary shadow-xs"
                  : "border-canvas-border bg-white hover:border-shade-40",
                isOutOfStock && "opacity-75 bg-canvas-cream/50"
              )}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-sm font-medium text-ink truncate">
                  {variant.name}
                </span>
                {isOutOfStock ? (
                  <span className="text-[10px] font-semibold text-red-600 uppercase">
                    Habis
                  </span>
                ) : (
                  <span className="text-[10px] text-ink-subtle">
                    Sisa {variant.stock}
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold text-primary">
                {formatRupiah(variant.price)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
