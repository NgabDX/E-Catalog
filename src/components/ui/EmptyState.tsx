import React from "react";
import Link from "next/link";
import { PackageOpen } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionText?: string;
  actionHref?: string;
}

export function EmptyState({
  title = "Produk tidak ditemukan",
  description = "Belum ada produk yang cocok dengan pencarian atau filter yang Anda pilih.",
  actionText = "Reset Filter",
  actionHref = "/katalog",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-canvas-cream border border-canvas-border my-6">
      <div className="w-16 h-16 rounded-full bg-canvas-surface flex items-center justify-center text-ink-subtle mb-4">
        <PackageOpen className="w-8 h-8 opacity-60" />
      </div>
      <h3 className="text-lg font-serif font-medium text-ink mb-1">{title}</h3>
      <p className="text-sm text-ink-muted max-w-md mb-6">{description}</p>
      {actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-medium bg-primary text-white hover:bg-primary-pressed transition"
        >
          {actionText}
        </Link>
      )}
    </div>
  );
}
