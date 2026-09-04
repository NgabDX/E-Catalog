import React from "react";
import Link from "next/link";
import { ExternalLink, UserCircle } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
  adminName?: string;
}

export function AdminHeader({ title, description, adminName = "Admin" }: AdminHeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-canvas-border px-8 flex items-center justify-between">
      <div>
        <h1 className="text-base font-serif font-semibold text-ink">{title}</h1>
        {description && <p className="text-xs text-ink-subtle">{description}</p>}
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/katalog"
          target="_blank"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-canvas-border text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Lihat Website</span>
        </Link>

        <div className="flex items-center gap-2 border-l border-canvas-border pl-4">
          <UserCircle className="w-6 h-6 text-primary" />
          <span className="text-xs font-medium text-ink">{adminName}</span>
        </div>
      </div>
    </header>
  );
}
