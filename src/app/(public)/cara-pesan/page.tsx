import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { MessageCircle, Search, PackageCheck, Send, FileText } from "lucide-react";
import { getAppSetting } from "@/lib/actions/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { getPageBySlug } from "@/lib/actions/content";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";

export const metadata = {
  title: "Cara Memesan Dupa - E-Catalog Bali Bagus",
  description:
    "Langkah mudah berbelanja dupa harum abu dingin melalui katalog online dan konfirmasi via WhatsApp.",
};

const DEFAULT_STEPS = [
  {
    tag: "Koleksi",
    icon: Search,
    title: "Pilih Aroma di Katalog",
    description:
      "Jelajahi pilihan dupa kami. Temukan aroma Cendana, Gaharu, Floral, atau Meditasi dengan filter ketersediaan stok aktual.",
  },
  {
    tag: "Ukuran",
    icon: PackageCheck,
    title: "Tentukan Varian Kemasan",
    description:
      "Buka detail dupa, pilih isi kemasan (Isi 20, 35, 50, atau 100 batang). Harga dan stok otomatis tertera secara transparan.",
  },
  {
    tag: "WhatsApp",
    icon: MessageCircle,
    title: "Klik Tombol Pemesanan",
    description:
      "Tekan tombol 'Pesan via WhatsApp'. Teks rincian nama produk, varian, dan harga otomatis terisi ke chat admin kami.",
  },
  {
    tag: "Pengiriman",
    icon: Send,
    title: "Konfirmasi & Packing Aman",
    description:
      "Admin mengonfirmasi alamat dan ongkir. Paket dikemas ekstra aman dengan bubble wrap tebal dan kardus pelindung anti-patah.",
  },
];

export default async function CaraPesanPage() {
  trackAnalyticsEvent({
    event_name: "page_view",
    metadata: { path: "/cara-pesan", title: "Cara Memesan Dupa" },
  }).catch(() => {});

  const [rawWa, pageData] = await Promise.all([
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
    getPageBySlug("cara-pesan"),
  ]);

  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Breadcrumbs items={[{ label: "Cara Pesan" }]} />

      <div className="space-y-2">
        <h1 className="text-3xl font-serif text-ink">
          {pageData?.title || "Cara Memesan Dupa"}
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Belanja dupa menjadi sangat praktis tanpa harus repot mendaftar akun atau mengingat password.
        </p>
      </div>

      {pageData && pageData.content ? (
        <div className="p-8 rounded-3xl bg-white border border-canvas-border shadow-xs text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap">
          {pageData.content}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          {DEFAULT_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-3xl bg-white border border-canvas-border space-y-3 relative overflow-hidden shadow-xs hover:border-shade-40 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-canvas-cream flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-canvas-cream text-[11px] font-semibold text-primary">
                    {item.tag}
                  </span>
                </div>
                <h3 className="font-serif font-medium text-lg text-ink">{item.title}</h3>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      )}

      <div className="p-8 rounded-3xl bg-canvas-cream border border-canvas-border text-center space-y-4">
        <h2 className="text-xl font-serif text-ink">Siap Memilih Dupa Favorit?</h2>
        <p className="text-xs text-ink-muted max-w-md mx-auto">
          Lihat koleksi lengkap dupa harum abu dingin kami sekarang juga dan rasakan ketenangan aroma istimewa.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/katalog"
            className="px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
          >
            Buka Katalog Dupa
          </Link>
          <Link
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
              "Halo, saya ingin berkonsultasi mengenai pemesanan dupa."
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-2.5 rounded-full bg-white border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-surface transition"
          >
            Chat Langsung CS
          </Link>
        </div>
      </div>
    </div>
  );
}
