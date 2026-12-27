"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Tags,
  ExternalLink,
  LogOut,
  Sparkles,
  ShoppingBag,
  Users,
  BarChart3,
  FileText,
  Settings,
  CreditCard,
  Activity,
  AlertTriangle,
  Handshake,
  TrendingUp,
  Truck,
} from "lucide-react";
import { logoutAdmin } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Pesanan Masuk", href: "/admin/orders", icon: ShoppingBag },
  { label: "Negosiasi B2B", href: "/admin/negotiations", icon: Handshake },
  { label: "Pembayaran", href: "/admin/payments", icon: CreditCard },
  { label: "Pelanggan", href: "/admin/customers", icon: Users },
  { label: "Katalog Produk", href: "/admin/products", icon: Package },
  { label: "Stok Menipis", href: "/admin/low-stock", icon: AlertTriangle },
  { label: "Kategori Dupa", href: "/admin/categories", icon: Tags },
  { label: "Rumus & Tier Grosir", href: "/admin/settings/wholesale", icon: TrendingUp },
  { label: "Logistik Bali", href: "/admin/settings/logistics", icon: Truck },
  { label: "Laporan Bisnis", href: "/admin/reports", icon: BarChart3 },
  { label: "Analitik Event", href: "/admin/analytics", icon: Activity },
  { label: "Konten & FAQ", href: "/admin/content/pages", icon: FileText },
  { label: "Pengaturan Toko", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-canvas-border flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-canvas-border gap-2.5">
        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="flex flex-col">
          <span className="font-serif font-bold text-sm text-ink leading-none">
            Bali Bagus Admin
          </span>
          <span className="text-[10px] text-ink-subtle uppercase tracking-wider font-semibold mt-0.5">
            Dupa Abu Dingin
          </span>
        </div>
      </div>

      {/* Nav Links */}
      <div className="flex-1 p-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition",
                isActive
                  ? "bg-primary text-white shadow-xs"
                  : "text-ink-muted hover:bg-canvas-cream hover:text-ink"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Link Cepat ke Publik */}
        <div className="pt-4 mt-4 border-t border-canvas-border/70">
          <Link
            href="/katalog"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-ink-subtle hover:bg-canvas-cream hover:text-ink transition"
          >
            <div className="flex items-center gap-3">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Lihat Toko Publik</span>
            </div>
          </Link>
        </div>
      </div>

      {/* Logout Action */}
      <div className="p-4 border-t border-canvas-border">
        <form action={logoutAdmin}>
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar (Logout)</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
