"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { generateWhatsAppUrl } from "@/lib/utils/whatsapp";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/actions/analytics";

interface ChatButtonProps {
  productName: string;
  variantName?: string | null;
  price?: number | null;
  isOutOfStock?: boolean;
  phoneNumber?: string | null;
  className?: string;
  label?: string;
  size?: "default" | "lg" | "sm";
  variant?: "primary" | "outline-on-light" | "outline-on-dark" | "sage";
}

/**
 * Pill button system as specified in Catalog_Dupa_Design.md:
 * - button-primary-pill: bg #9C4A22, text #FDFBF7, rounded: pill, padding: 12px 24px
 * - button-primary-pill-pressed: bg #7F3B1B
 * - button-outline-on-light: border #201A17, text #201A17
 * - button-outline-on-dark: border #FDFBF7, text #FDFBF7
 * - button-sage-pill: bg #DDE2D6, text #201A17
 */
export function ChatButton({
  productName,
  variantName,
  price,
  isOutOfStock = false,
  phoneNumber,
  className,
  label,
  size = "default",
  variant = "primary",
}: ChatButtonProps) {
  const whatsappUrl = generateWhatsAppUrl({
    phoneNumber,
    productName,
    variantName,
    price,
    isOutOfStock,
  });

  const buttonText =
    label ||
    (isOutOfStock
      ? "Tanya Ketersediaan Stok"
      : variantName
      ? "Pesan via WhatsApp"
      : "Konsultasi Produk via WA");

  return (
    <Link
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        trackEvent({
          event_name: "chat_click",
          metadata: {
            productName,
            variantName: variantName || null,
            price: price || null,
            isOutOfStock,
          },
        }).catch(() => {});
      }}
      className={cn(
        "inline-flex items-center justify-center font-medium rounded-pill transition active:scale-98 shadow-xs",
        size === "sm" && "px-4 py-1.5 text-xs gap-1.5",
        size === "default" && "px-6 py-3 text-sm gap-2",
        size === "lg" && "px-8 py-3.5 text-base gap-2.5 font-semibold",
        // Polarity variants
        isOutOfStock
          ? "bg-canvas-surface text-ink hover:bg-shade-30 border border-canvas-border"
          : variant === "primary"
          ? "bg-primary text-on-primary hover:bg-primary-pressed"
          : variant === "outline-on-dark"
          ? "bg-transparent border border-on-dark text-on-dark hover:bg-white/10"
          : variant === "sage"
          ? "bg-sage-10 text-ink hover:bg-sage-10/80"
          : "bg-transparent border border-ink text-ink hover:bg-canvas-cream",
        className
      )}
    >
      <MessageCircle className={cn(size === "lg" ? "w-5 h-5" : "w-4 h-4")} />
      <span>{buttonText}</span>
    </Link>
  );
}
