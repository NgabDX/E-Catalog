import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Sparkles, ShieldCheck, Heart, Leaf, MessageCircle } from "lucide-react";
import { getAppSettingsMap } from "@/lib/actions/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { getPageBySlug } from "@/lib/actions/content";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";

export const metadata = {
  title: "Tentang Kami - Dupa Harum Abu Dingin Bali Bagus",
  description:
    "Mengenal dedikasi Bali Bagus dalam memproduksi dupa harum berkualitas premium dengan teknologi abu dingin yang aman dan nyaman.",
};

export default async function TentangKamiPage() {
  trackAnalyticsEvent({
    event_name: "page_view",
    metadata: { path: "/tentang-kami", title: "Tentang Kami" },
  }).catch(() => {});

  const [settingsMap, pageData] = await Promise.all([
    getAppSettingsMap(),
    getPageBySlug("tentang-kami"),
  ]);

  const storeName = settingsMap["store_name"] || "Bali Bagus";
  const rawWa = settingsMap["whatsapp_number"] || process.env.WHATSAPP_NUMBER || "6281234567890";
  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Breadcrumbs items={[{ label: "Tentang Kami" }]} />

      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-canvas-cream border border-canvas-border text-xs font-semibold text-primary">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Wewangian Tradisi Pilihan</span>
        </div>
        <h1 className="text-3xl font-serif text-ink">
          {pageData?.title || `Mengenal ${storeName} Dupa Abu Dingin`}
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Kenyamanan persembahyangan dan kesegaran ruangan Anda adalah prioritas utama kami.
        </p>
      </div>

      {pageData && pageData.content ? (
        <div className="p-8 rounded-3xl bg-white border border-canvas-border shadow-xs text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap">
          {pageData.content}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-8 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-4 text-xs sm:text-sm text-ink-muted leading-relaxed">
            <h2 className="font-serif text-xl font-bold text-ink">
              Filosofi & Komitmen Kami
            </h2>
            <p>
              Berangkat dari rasa hormat yang mendalam terhadap tradisi doa dan ketenangan meditasi di Pulau Dewata, <strong>{storeName}</strong> hadir membawa inovasi dupa dengan formulasi <em>Abu Dingin</em>.
            </p>
            <p>
              Seringkali kekhusyukan terganggu oleh bara abu dupa yang jatuh membakar taplak meja, merusak lantai marmer, atau melukai tangan saat ritual upacara. Melalui pemilihan serbuk kayu gaharu, cendana, serta minyak esensial murni, kami menghadirkan dupa yang abunya langsung mendingin begitu terlepas dari batangnya.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-8 rounded-3xl bg-white border border-canvas-border space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-canvas-cream flex items-center justify-center text-primary">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-xl text-ink">Abu Dingin Tidak Melukai</h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Abu yang gugur seketika kehilangan kalor panas. Aman saat tersentuh kulit secara tidak sengaja dan tidak akan meninggalkan bekas hangus pada meja kayu atau lantai marmer persembahyangan Anda.
                </p>
              </div>
              <div className="pt-2 border-t border-canvas-border flex items-center gap-2 text-xs font-medium text-primary">
                <Sparkles className="w-4 h-4" />
                <span>Teknologi persembahyangan higienis dan tenteram</span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="p-6 rounded-3xl bg-white border border-canvas-border space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-canvas-cream flex items-center justify-center text-primary flex-shrink-0">
                    <Leaf className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-semibold text-base text-ink">Bahan Alami Pilihan</h3>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Bebas zat kimia menyengat. Asap lembut dan ramah pernapasan, tidak membuat mata pedih atau batuk saat ibadah khusyuk.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-canvas-border space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-canvas-cream flex items-center justify-center text-primary flex-shrink-0">
                    <Heart className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-semibold text-base text-ink">Konsultasi Kekeluargaan</h3>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Admin ramah siap memandu Anda memilih aroma yang sesuai untuk ritual harian rumah tangga maupun upacara yadnya skala besar.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Consultation Banner */}
      <div className="p-8 rounded-3xl bg-canvas-cream border border-canvas-border flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="font-serif text-lg font-bold text-ink">
            Ingin Tahu Lebih Banyak Seputar Dupa Kami?
          </h3>
          <p className="text-xs text-ink-muted">
            Konsultasikan pilihan dupa terbaik untuk kebutuhan rumah atau pura Anda bersama kami.
          </p>
        </div>
        <Link
          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
            `Halo ${storeName}, saya ingin berkonsultasi seputar pilihan dupa harum abu dingin.`
          )}`}
          target="_blank"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs flex-shrink-0 active:scale-[0.98]"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Chat WhatsApp Admin</span>
        </Link>
      </div>
    </div>
  );
}
