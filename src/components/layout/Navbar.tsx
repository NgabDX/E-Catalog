import React from "react";
import Link from "next/link";
import { Sparkles, MessageCircle, User, LogOut, Package, Shield } from "lucide-react";
import { getAppSetting } from "@/lib/actions/settings";
import { getCurrentCustomer, getCurrentAdmin, logoutCustomer } from "@/lib/actions/auth";
import { formatPhoneNumber } from "@/lib/utils";

export async function Navbar() {
  const [storeName, rawWa, customerAuth, adminAuth] = await Promise.all([
    getAppSetting("store_name", "Bali Bagus"),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
    getCurrentCustomer(),
    getCurrentAdmin(),
  ]);

  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <header className="sticky top-0 z-30 bg-canvas-light/95 backdrop-blur-md border-b border-canvas-border transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-xs group-hover:bg-primary-pressed transition">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif font-bold text-lg tracking-tight text-ink group-hover:text-primary transition">
              {storeName}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-ink-subtle -mt-1 font-medium">
              Dupa Abu Dingin
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-ink-muted">
          <Link href="/" className="hover:text-primary transition">
            Beranda
          </Link>
          <Link href="/katalog" className="hover:text-primary transition">
            Katalog Dupa
          </Link>
          <Link
            href="/grosir"
            className="hover:text-primary transition font-bold text-primary flex items-center gap-1.5"
          >
            <span>Grosir Kiloan (B2B)</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-primary text-white uppercase font-bold">
              Bali
            </span>
          </Link>
          <Link href="/cara-pesan" className="hover:text-primary transition">
            Cara Pesan
          </Link>
          <Link href="/faq" className="hover:text-primary transition">
            FAQ
          </Link>
          <Link href="/kontak" className="hover:text-primary transition">
            Kontak
          </Link>
        </nav>

        {/* Right Actions: Auth & WhatsApp */}
        <div className="flex items-center gap-3">
          {/* Status Akun Pengguna */}
          {customerAuth.authorized && customerAuth.profile ? (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-canvas-border bg-white text-xs font-medium text-ink hover:bg-canvas-cream transition shadow-xs"
              >
                <User className="w-3.5 h-3.5 text-primary" />
                <span className="hidden sm:inline">{customerAuth.profile.full_name.split(" ")[0]}</span>
                <span className="sm:hidden">Akun</span>
              </Link>
              <form action={logoutCustomer}>
                <button
                  type="submit"
                  className="p-1.5 rounded-full border border-canvas-border bg-white text-ink-subtle hover:text-red-600 hover:bg-red-50 transition"
                  title="Keluar"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : adminAuth.authorized ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-canvas-night text-on-dark text-xs font-medium hover:bg-black transition shadow-xs"
            >
              <Shield className="w-3 h-3 text-primary-on-dark" />
              <span>Admin Panel</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-full text-ink-muted hover:text-ink font-medium transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full bg-canvas-surface border border-canvas-border text-ink font-medium hover:bg-shade-30 transition"
              >
                Daftar
              </Link>
            </div>
          )}

          {/* Tombol Chat WA Utama */}
          <Link
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent("Halo Bali Bagus, saya ingin bertanya seputar produk dupa.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#25D366] text-white hover:bg-[#20bd5a] transition shadow-xs"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">WhatsApp</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
