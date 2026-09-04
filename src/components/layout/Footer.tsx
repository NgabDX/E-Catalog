import React from "react";
import Link from "next/link";
import { Sparkles, Phone, ShieldCheck, Heart } from "lucide-react";
import { getAppSetting } from "@/lib/actions/settings";

export async function Footer() {
  const storeName = await getAppSetting("store_name", "Bali Bagus");
  const rawWa = await getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890");

  return (
    <footer className="bg-canvas-cream border-t border-canvas-border mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="font-serif font-bold text-lg text-ink">
                {storeName}
              </span>
            </div>
            <p className="text-sm text-ink-muted max-w-sm leading-relaxed">
              Koleksi dupa harum berkualitas premium dengan teknologi abu dingin. Tidak perih di mata, asap lembut, dan aroma tahan lama untuk ketenangan ibadah serta relaksasi.
            </p>
          </div>

          {/* Nav Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Menu Navigasi
            </h4>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link href="/katalog" className="hover:text-primary transition">
                  Katalog Dupa
                </Link>
              </li>
              <li>
                <Link href="/cara-pesan" className="hover:text-primary transition">
                  Cara Memesan
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-primary transition">
                  Tanya Jawab (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="hover:text-primary transition">
                  Kontak Penjual
                </Link>
              </li>
              <li>
                <Link href="/tentang-kami" className="hover:text-primary transition">
                  Tentang Kami
                </Link>
              </li>
              <li>
                <Link href="/kebijakan-pengiriman" className="hover:text-primary transition">
                  Kebijakan Pengiriman
                </Link>
              </li>
            </ul>
          </div>

          {/* Keunggulan */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Jaminan Kualitas
            </h4>
            <ul className="space-y-2 text-xs text-ink-subtle">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Abu tidak panas jika tersentuh</span>
              </li>
              <li className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-primary" />
                <span>Bahan alami ramah pernapasan</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" />
                <span>Respon ramah via WhatsApp: +{rawWa}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-canvas-border mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-subtle">
          <p>© {new Date().getFullYear()} {storeName}. Hak Cipta Dilindungi.</p>
          <Link href="/admin/login" className="hover:text-ink transition">
            Portal Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
