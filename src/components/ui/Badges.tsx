import React from "react";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

interface BadgeProps {
  className?: string;
  children: React.ReactNode;
}

/**
 * scent-tag-pill:
 * backgroundColor: "{colors.sage-10}" (#DDE2D6)
 * textColor: "{colors.ink}" (#201A17)
 * rounded: pill
 */
export function CategoryBadge({ className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-pill text-[11px] font-semibold tracking-wider uppercase bg-sage-10 text-ink border border-sage-10/80",
        className
      )}
    >
      {children}
    </span>
  );
}

export function FeaturedBadge({ className, children = "Unggulan" }: { className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-3 py-1 rounded-pill text-[11px] font-semibold bg-sand-10 text-primary border border-shade-30 shadow-xs",
        className
      )}
    >
      <Sparkles className="w-3 h-3 text-primary" />
      <span>{children}</span>
    </span>
  );
}

export function StockBadge({
  stock,
  className,
}: {
  stock: number;
  className?: string;
}) {
  const isAvailable = stock > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-pill text-[11px] font-medium tracking-wide",
        isAvailable
          ? "bg-sage-soft text-sage border border-sage-10"
          : "bg-red-50 text-red-700 border border-red-200",
        className
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full mr-1.5",
          isAvailable ? "bg-sage" : "bg-red-500"
        )}
      />
      {isAvailable ? `Tersedia (${stock})` : "Stok Habis"}
    </span>
  );
}
