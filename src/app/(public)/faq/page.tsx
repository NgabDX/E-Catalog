import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { HelpCircle } from "lucide-react";
import { getAppSetting } from "@/lib/actions/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { getActiveFaqs } from "@/lib/actions/content";
import { trackAnalyticsEvent } from "@/lib/actions/analytics";

export const metadata = {
  title: "Pertanyaan Umum (FAQ) - Dupa Harum Abu Dingin",
  description:
    "Pertanyaan yang sering diajukan mengenai dupa harum abu dingin, proses pemesanan, dan pengiriman dupa.",
};

const DEFAULT_FAQS = [
  {
    q: "Apa yang dimaksud dengan Dupa Abu Dingin?",
    a: "Dupa abu dingin adalah dupa yang diproduksi dengan formulasi khusus sehingga abu pembakaran yang jatuh tidak menyimpan panas tinggi. Bila abunya tersentuh kulit tangan atau jatuh di lantai/taplak meja, tidak akan terasa melepuh atau membakar.",
  },
  {
    q: "Apakah dupa ini aman untuk pernapasan anak-anak dan lansia?",
    a: "Ya, dupa kami dibuat menggunakan bahan baku kayu herbal pilihan dan sari minyak wangi berkualitas tanpa zat kimia berbahaya. Asapnya tipis, lembut, dan tidak membuat mata pedih.",
  },
  {
    q: "Bagaimana cara melakukan pemesanan di website ini?",
    a: "Pilih produk dupa yang Anda sukai di katalog, pilih ukuran kemasan yang diinginkan, lalu klik tombol 'Pesan via WhatsApp'. Pesan otomatis akan terisi lengkap dan Anda tinggal mengirimkannya ke WhatsApp kami.",
  },
  {
    q: "Apakah saya harus membuat akun untuk berbelanja?",
    a: "Tidak perlu! Di Fase katalog ini, Anda dapat langsung melihat seluruh harga, stok, dan memesan tanpa perlu registrasi akun atau login.",
  },
  {
    q: "Bagaimana jika stok varian yang saya inginkan habis?",
    a: "Jika varian bertanda 'Habis', tombol chat akan otomatis berubah menjadi 'Tanya Ketersediaan Stok'. Anda tetap dapat menanyakan kepada admin kapan dupa tersebut ready kembali melalui WhatsApp.",
  },
  {
    q: "Dari mana dupa ini dikirimkan?",
    a: "Semua pengiriman dilakukan langsung dari workshop kami di Bali ke seluruh wilayah Indonesia menggunakan ekspedisi terpercaya (JNE, J&T, SiCepat, dll).",
  },
];

export default async function FaqPage() {
  // Non-blocking analytics
  trackAnalyticsEvent({
    event_name: "page_view",
    metadata: { path: "/faq", title: "Pertanyaan Umum (FAQ)" },
  }).catch(() => {});

  const [rawWa, dbFaqs] = await Promise.all([
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
    getActiveFaqs(),
  ]);

  const cleanWa = formatPhoneNumber(rawWa);

  // Use DB FAQs if available, otherwise fall back to editorial static FAQs
  const displayFaqs =
    dbFaqs.length > 0
      ? dbFaqs.map((f) => ({ q: f.question, a: f.answer }))
      : DEFAULT_FAQS;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <Breadcrumbs items={[{ label: "FAQ" }]} />

      <div className="space-y-2">
        <h1 className="text-3xl font-serif text-ink">Pertanyaan Umum (FAQ)</h1>
        <p className="text-sm text-ink-muted">
          Temukan jawaban atas pertanyaan seputar produk dupa abu dingin dan cara pemesanan.
        </p>
      </div>

      <div className="space-y-4 pt-2">
        {displayFaqs.map((item, idx) => (
          <div
            key={idx}
            className="p-6 rounded-3xl bg-white border border-canvas-border space-y-2 shadow-xs hover:border-shade-40 transition"
          >
            <h3 className="font-serif font-medium text-base text-ink flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed pl-8 whitespace-pre-wrap">
              {item.a}
            </p>
          </div>
        ))}
      </div>

      <div className="p-8 rounded-3xl bg-canvas-cream border border-canvas-border text-center space-y-3">
        <h4 className="font-serif text-lg text-ink font-medium">Punya Pertanyaan Lain?</h4>
        <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
          Tim customer service kami siap membantu menjawab pertanyaan Anda seputar dupa harum abu dingin.
        </p>
        <Link
          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
            "Halo CS Bali Bagus, saya ingin menanyakan hal lain seputar dupa."
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
        >
          <span>Hubungi via WhatsApp</span>
        </Link>
      </div>
    </div>
  );
}
