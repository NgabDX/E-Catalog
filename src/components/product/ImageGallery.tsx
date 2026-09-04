"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface GalleryImage {
  id: string;
  url: string;
  alt_text?: string | null;
  is_primary?: boolean;
}

interface ImageGalleryProps {
  images: GalleryImage[];
  productName: string;
}

export function ImageGallery({ images, productName }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const fallbackImage = "/images/placeholder/incense-placeholder.svg";
  const displayImages = images.length > 0 ? images : [{ id: "placeholder", url: fallbackImage, alt_text: productName }];
  const currentImage = displayImages[selectedIndex] || displayImages[0];

  return (
    <div className="flex flex-col gap-3">
      {/* Main Preview Image */}
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-canvas-cream border border-canvas-border shadow-xs">
        <Image
          src={currentImage.url}
          alt={currentImage.alt_text || productName}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-center transition-all duration-300"
        />
      </div>

      {/* Thumbnail Bar */}
      {displayImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {displayImages.map((img, index) => {
            const isSelected = selectedIndex === index;
            return (
              <button
                key={img.id || index}
                type="button"
                onClick={() => setSelectedIndex(index)}
                className={cn(
                  "relative w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 transition",
                  isSelected
                    ? "border-primary ring-1 ring-primary"
                    : "border-transparent opacity-60 hover:opacity-100"
                )}
              >
                <Image
                  src={img.url}
                  alt={img.alt_text || `${productName} ${index + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
