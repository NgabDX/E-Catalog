import React from "react";
import { cn } from "@/lib/utils";

interface OrderStatusBadgeProps {
  status: string;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  let label = status;
  let style = "bg-canvas-cream text-ink-muted border-canvas-border";

  switch (status.toLowerCase()) {
    case "pending":
      label = "Menunggu Konfirmasi";
      style = "bg-amber-50 text-amber-700 border-amber-200";
      break;
    case "paid":
      label = "Pembayaran Dikonfirmasi";
      style = "bg-emerald-50 text-emerald-700 border-emerald-200";
      break;
    case "processing":
      label = "Sedang Diproses";
      style = "bg-indigo-50 text-indigo-700 border-indigo-200";
      break;
    case "shipped":
      label = "Dikirim";
      style = "bg-sky-50 text-sky-700 border-sky-200";
      break;
    case "completed":
      label = "Selesai";
      style = "bg-sage-soft text-sage border-sage-10";
      break;
    case "cancelled":
      label = "Dibatalkan";
      style = "bg-red-50 text-red-700 border-red-200";
      break;
    default:
      label = status;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border tracking-wide",
        style,
        className
      )}
    >
      {label}
    </span>
  );
}
