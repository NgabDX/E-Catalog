import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Truck, ShieldCheck, Clock, PackageCheck, AlertCircle, MessageCircle } from "lucide-react";
import { getAppSettingsMap } from "@/lib/actions/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { getPageBySlug } from "@/lib/actions/content";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";

export const metadata = {
  title: "Kebijakan Pengiriman Dupa - E-Catalog Bali Bagus",
  description:
    "Informasi lengkap mengenai packing dupa aman anti-patah, estimasi pengiriman, mitra ekspedisi, dan pelacakan resi.",
};

const DEFAULT_SHIPPING_POINTS = [
  {
    icon: PackageCheck,
    title: "Proteksi Kemasan Ekstra Aman (Anti-Patah)",
    description:
      "Batang dupa sangat sensitif terhadap tekanan. Setiap pesanan kami bungkus dengan beberapa lapis bubble wrap tebal, diselipkan ke dalam kardus pelindung kaku, dan diberi lakban/stiker Fragile (Jangan Dibanting).",
  },
  {
    icon: Truck,
    title: "Jangkauan Seluruh Indonesia & Mitra Kurir",
    description:
      "Semua pesanan dikirim langsung dari Denpasar, Bali ke seluruh kota dan kabupaten di Indonesia melalui mitra ekspedisi terpercaya seperti JNE, J&T Express, SiCepat, dan Anteraja.",
  },
  {
    icon: Clock,
    title: "Waktu Proses & Input Nomor Resi",
    description:
      "Pesanan yang telah dikonfirmasi pembayarannya akan diproses dan diserahkan ke pihak kurir dalam 1x24 jam kerja (Senin - Sabtu). Nomor resi otomatis diperbarui di sistem dan dapat dicek pada akun Anda atau ditanyakan ke CS.",
  },
  {
    icon: ShieldCheck,
    title: "Garansi Penggantian Dupa Rusak",
    description:
      "Apabila paket tiba dalam kondisi rusak parah atau dupa patah karena kelalaian pihak ekspedisi, silakan sertakan rekaman video unboxing saat pertama kali membuka paket untuk kami bantu proses klaim penggantian.",
  },
];

export default async function KebijakanPengirimanPage() {
  trackAnalyticsEvent({
    event_name: "page_view",
    metadata: { path: "/kebijakan-pengiriman", title: "Kebijakan Pengiriman" },
  }).catch(() => {});

  const [settingsMap, pageData] = await Promise.all([
    getAppSettingsMap(),
    getPageBySlug("kebijakan-pengiriman"),
  ]);

  const storeName = settingsMap["store_name"] || "Bali Bagus";
  const rawWa = settingsMap["whatsapp_number"] || process.env.WHATSAPP_NUMBER || "6281234567890";
  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Breadcrumbs items={[{ label: "Kebijakan Pengiriman" }]} />

      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-canvas-cream border border-canvas-border text-xs font-semibold text-primary">
          <Truck className="w-3.5 h-3.5" />
          <span>Pengiriman Aman & Bergaransi</span>
        </div>
        <h1 className="text-3xl font-serif text-ink">
          {pageData?.title || "Kebijakan Pengiriman Dupa"}
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Kami memastikan setiap batang dupa tiba di rumah Anda dalam kondisi wangi utuh dan siap digunakan.
        </p>
      </div>

      {pageData && pageData.content ? (
        <div className="p-8 rounded-3xl bg-white border border-canvas-border shadow-xs text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap">
          {pageData.content}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DEFAULT_SHIPPING_POINTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-white border border-canvas-border space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-canvas-cream flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif font-semibold text-base text-ink">{item.title}</h3>
                  <p className="text-xs text-ink-muted leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>

          <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/60 flex items-start gap-4">
            <AlertCircle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <span className="font-semibold block">Catatan Estimasi Waktu Pengiriman:</span>
              <p className="text-amber-800 leading-relaxed">
                Pengiriman wilayah Bali biasanya memakan waktu 1-2 hari kerja, Pulau Jawa 2-3 hari kerja, dan luar Pulau Jawa sekitar 3-5 hari kerja tergantung jangkauan zona kurir ekspedisi.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Support CTA */}
      <div className="p-8 rounded-3xl bg-canvas-cream border border-canvas-border flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="font-serif text-lg font-bold text-ink">
            Butuh Bantuan Pelacakan Resi atau Ongkos Kirim?
          </h3>
          <p className="text-xs text-ink-muted">
            Admin kami siap membantu mengecek status paket dan estimasi tarif kirim ke kecamatan Anda.
          </p>
        </div>
        <Link
          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
            `Halo ${storeName}, saya ingin menanyakan informasi pengiriman atau ongkos kirim dupa.`
          )}`}
          target="_blank"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs flex-shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Tanya Admin via WhatsApp</span>
        </Link>
      </div>
    </div>
  );
}
