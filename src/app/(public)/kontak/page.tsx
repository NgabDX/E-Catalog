import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Phone, MapPin, Clock, MessageCircle, Sparkles } from "lucide-react";
import { getAppSettingsMap } from "@/lib/actions/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { getPageBySlug } from "@/lib/actions/content";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";

export const metadata = {
  title: "Kontak Kami - Dupa Harum Abu Dingin Bali Bagus",
  description:
    "Hubungi layanan pelanggan Bali Bagus untuk informasi produk dupa, konsultasi aroma, dan konfirmasi pesanan.",
};

export default async function KontakPage() {
  trackAnalyticsEvent({
    event_name: "page_view",
    metadata: { path: "/kontak", title: "Kontak Kami" },
  }).catch(() => {});

  const [settingsMap, pageData] = await Promise.all([
    getAppSettingsMap(),
    getPageBySlug("kontak"),
  ]);

  const storeName = settingsMap["store_name"] || "Bali Bagus";
  const rawWa = settingsMap["whatsapp_number"] || process.env.WHATSAPP_NUMBER || "6281234567890";
  const storeAddress = settingsMap["store_address"] || "Denpasar, Bali, Indonesia";
  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Breadcrumbs items={[{ label: "Kontak" }]} />

      <div className="space-y-2">
        <h1 className="text-3xl font-serif text-ink">
          {pageData?.title || "Hubungi Kami"}
        </h1>
        <p className="text-sm text-ink-muted">
          Kami siap membantu kebutuhan dupa harum untuk persembahyangan dan aroma ruangan Anda.
        </p>
      </div>

      {pageData && pageData.content && (
        <div className="p-6 rounded-2xl bg-white border border-canvas-border text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap">
          {pageData.content}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Info Card */}
        <div className="p-8 rounded-3xl bg-white border border-canvas-border space-y-6">
          <div className="flex items-center gap-2 text-primary font-serif font-semibold text-lg">
            <Sparkles className="w-5 h-5" />
            <span>{storeName}</span>
          </div>

          <div className="space-y-5 text-sm text-ink-muted">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-canvas-cream flex items-center justify-center text-primary flex-shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-ink text-xs font-semibold mb-0.5">Alamat Workshop / Toko:</strong>
                <span className="text-xs leading-relaxed">{storeAddress}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-canvas-cream flex items-center justify-center text-primary flex-shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-ink text-xs font-semibold mb-0.5">Jam Operasional Layanan Chat:</strong>
                <span className="text-xs">Senin - Minggu: 08.00 - 21.00 WITA</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-canvas-cream flex items-center justify-center text-primary flex-shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-ink text-xs font-semibold mb-0.5">Nomor WhatsApp Resmi:</strong>
                <span className="text-xs">+{cleanWa}</span>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Direct CTA Card */}
        <div className="p-8 rounded-3xl bg-canvas-cream border border-canvas-border flex flex-col justify-between space-y-6 text-center md:text-left">
          <div className="space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-canvas-border text-[11px] font-semibold text-primary">
              Layanan Respons Cepat
            </span>
            <h3 className="font-serif text-xl text-ink">
              Konsultasi Langsung Melalui WhatsApp
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              Ingin menanyakan rekomendasi aroma, pembelian dalam jumlah banyak/grosir, atau status ketersediaan dupa? Hubungi admin kami sekarang.
            </p>
          </div>

          <Link
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent("Halo Bali Bagus, saya ingin berkonsultasi mengenai dupa harum abu dingin.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-white font-semibold text-sm hover:bg-primary-pressed transition shadow-xs active:scale-[0.98]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat Admin di WhatsApp</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
