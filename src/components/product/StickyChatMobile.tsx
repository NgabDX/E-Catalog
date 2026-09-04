import React from "react";
import { ChatButton } from "./ChatButton";
import { formatRupiah } from "@/lib/utils/formatters";

interface StickyChatMobileProps {
  productName: string;
  variantName?: string | null;
  price?: number | null;
  isOutOfStock?: boolean;
  phoneNumber?: string | null;
}

export function StickyChatMobile({
  productName,
  variantName,
  price,
  isOutOfStock,
  phoneNumber,
}: StickyChatMobileProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-canvas-border p-3 md:hidden shadow-lg">
      <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
        <div className="flex flex-col min-w-0">
          <span className="text-xs text-ink-subtle truncate">
            {variantName ? `Ukuran: ${variantName}` : "Pilih Varian"}
          </span>
          <span className="text-sm font-semibold text-primary">
            {price ? formatRupiah(price) : "-"}
          </span>
        </div>
        <div className="flex-1 max-w-[210px]">
          <ChatButton
            productName={productName}
            variantName={variantName}
            price={price}
            isOutOfStock={isOutOfStock}
            phoneNumber={phoneNumber}
            size="default"
            className="w-full text-xs px-3 py-2.5"
            label={isOutOfStock ? "Tanya Stok" : "Pesan via WA"}
          />
        </div>
      </div>
    </div>
  );
}
