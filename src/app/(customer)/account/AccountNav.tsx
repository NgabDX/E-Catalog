"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, MapPin, Package, LogOut } from "lucide-react";
import { logoutCustomer } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Ringkasan Akun", href: "/account", icon: User, exact: true },
  { label: "Riwayat Pesanan", href: "/account/orders", icon: Package },
  { label: "Buku Alamat", href: "/account/addresses", icon: MapPin },
  { label: "Edit Profil", href: "/account/profile", icon: User },
];

export function AccountNav() {
  const pathname = usePathname();

  return (
    <aside className="w-full md:w-64 bg-white rounded-3xl p-5 border border-canvas-border shadow-xs space-y-2 flex-shrink-0 h-fit">
      <div className="text-xs font-semibold uppercase tracking-wider text-ink-subtle px-3 py-1">
        Menu Pelanggan
      </div>

      <nav className="space-y-1">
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
      </nav>

      <div className="pt-3 border-t border-canvas-border">
        <form action={logoutCustomer}>
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
