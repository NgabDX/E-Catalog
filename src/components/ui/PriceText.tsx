import React from "react";
import { formatRupiah, cn } from "@/lib/utils";

interface PriceTextProps {
  price: number;
  prefix?: string;
  className?: string;
  priceClassName?: string;
}

export function PriceText({
  price,
  prefix,
  className,
  priceClassName,
}: PriceTextProps) {
  return (
    <div className={cn("inline-flex items-baseline gap-1", className)}>
      {prefix && (
        <span className="text-xs text-ink-subtle font-normal">{prefix}</span>
      )}
      <span className={cn("font-semibold text-primary", priceClassName)}>
        {formatRupiah(price)}
      </span>
    </div>
  );
}
