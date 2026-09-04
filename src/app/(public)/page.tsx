import React from "react";
import Link from "next/link";
import Image from "next/image";
import { getFeaturedProducts } from "@/lib/actions/public";
import { getAppSetting } from "@/lib/actions/settings";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Sparkles, ShieldCheck, Leaf, MessageCircle, ArrowRight } from "lucide-react";
import { formatPhoneNumber } from "@/lib/utils";

// Reading this as: e-commerce catalog landing and editorial store for premium Balinese cold-ash incense,
// for design-conscious consumers and traditional ceremony worshippers, with a calm, tactile, craft-rooted
// editorial language, leaning toward Warm Charcoal / Rice Paper Canvas with terracotta accent,
// restrained typography, and asymmetric bento rhythm.
// Dial configuration: DESIGN_VARIANCE: 7, MOTION_INTENSITY: 4, VISUAL_DENSITY: 3.

export const metadata = {
  title: "Dupa Harum Abu Dingin Bali Bagus - Keharuman Sakral & Abu Dingin",
  description: "Koleksi dupa harum abu dingin khas Bali. Abu tidak panas jika tersentuh, aroma lembut alami, tidak pedih di mata, dan tahan lama.",
};

export default async function HomePage() {
  const [featuredProducts, storeName, rawWa] = await Promise.all([
    getFeaturedProducts(4),
    getAppSetting("store_name", "Bali Bagus"),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
  ]);

  const cleanWa = formatPhoneNumber(rawWa);

  return (
    <div className="space-y-16 sm:space-y-24 py-2">
      {/* 1. Asymmetric Split Hero */}
      <section className="relative rounded-3xl bg-canvas-night text-on-dark border border-canvas-border-dark overflow-hidden p-8 sm:p-12 lg:p-16 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent pointer-events-none" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Focused Narrative */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-canvas-surface-dark border border-canvas-border-dark text-xs font-medium text-primary-on-dark">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Wewangian Tradisi Bali</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-light text-on-dark tracking-tight leading-[1.1]">
              Keharuman Sakral, <br />
              <span className="italic font-normal text-primary-on-dark">Abu Aman & Dingin</span>
            </h1>

            <p className="text-xs sm:text-sm text-shade-40 leading-relaxed max-w-lg font-sans font-light">
              Dupa murni persembahyangan dan aromaterapi. Abu seketika mendingin saat jatuh, aman di kulit dan tanpa asap pedih.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
              >
                <span>Jelajahi Katalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={`https://wa.me/${cleanWa}?text=${encodeURIComponent("Halo Bali Bagus, saya ingin berkonsultasi mengenai dupa harum abu dingin.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-canvas-border-dark bg-canvas-surface-dark text-on-dark text-xs font-medium hover:bg-white/10 transition"
              >
                <MessageCircle className="w-3.5 h-3.5 text-primary-on-dark" />
                <span>Konsultasi WhatsApp</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Authentic Visual Atmosphere */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-2xl overflow-hidden border border-canvas-border-dark shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80"
                alt="Batang dupa harum abu dingin dan ornamen ritual Bali"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover object-center brightness-90 hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-canvas-night/70 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 p-3 rounded-xl bg-canvas-night/80 backdrop-blur-md border border-white/10 text-xs text-shade-40">
                <p className="font-serif text-white font-medium">100% Abu Dingin</p>
                <p className="text-[11px] text-shade-40">Tidak membakar kain dan aman tersentuh tangan.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Incense Collection */}
      {featuredProducts.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-canvas-border pb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Koleksi Pilihan
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-medium text-ink mt-1">
                Dupa Harum Unggulan
              </h2>
            </div>
            <Link
              href="/katalog"
              className="text-xs font-medium text-primary hover:text-primary-pressed inline-flex items-center gap-1 transition"
            >
              <span>Buka Seluruh Katalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <ProductGrid products={featuredProducts} />
        </section>
      )}

      {/* 3. Asymmetric Bento Grid: Craft, Purity, & Comfort (Replaces banned 3 equal cards) */}
      <section className="space-y-6">
        <div className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            Teknologi & Kualitas
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-medium text-ink">
            Kenyamanan Dupa Abu Dingin
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Hero Tile: 7 cols */}
          <div className="lg:col-span-7 rounded-3xl bg-sand-10 border border-shade-30 p-8 sm:p-10 flex flex-col justify-between space-y-6 relative overflow-hidden">
            <div className="w-12 h-12 rounded-2xl bg-white border border-shade-30 flex items-center justify-center text-primary shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="space-y-3 max-w-lg">
              <h3 className="font-serif text-2xl font-bold text-ink">
                Formulasi Abu Dingin Seketika
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Sisa abu pembakaran seketika kehilangan panas begitu terlepas dari batangnya. Aman bila tak sengaja tersentuh kulit saat prosesi sembahyang, serta tidak membakar taplak meja atau mengotori marmer pura dan rumah.
              </p>
            </div>

            <div className="pt-2 border-t border-shade-30/60 flex items-center gap-4 text-xs text-ink-subtle">
              <span>Aman di Kulit</span>
              <span>•</span>
              <span>Bebas Percikan Api</span>
              <span>•</span>
              <span>Ramah Anak</span>
            </div>
          </div>

          {/* Right Stacked Tiles: 5 cols */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="flex-1 rounded-3xl bg-white border border-canvas-border p-6 sm:p-8 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-canvas-cream flex items-center justify-center text-primary">
                <Leaf className="w-5 h-5" />
              </div>
              <h4 className="font-serif text-lg font-semibold text-ink">
                Bahan Alami & Asap Lembut
              </h4>
              <p className="text-xs text-ink-muted leading-relaxed">
                Terbuat dari serbuk kayu gaharu dan cendana pilihan tanpa bahan kimia nitrosamin. Asapnya tipis dan tidak membuat mata pedih.
              </p>
            </div>

            <div className="flex-1 rounded-3xl bg-white border border-canvas-border p-6 sm:p-8 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-canvas-cream flex items-center justify-center text-primary">
                <MessageCircle className="w-5 h-5" />
              </div>
              <h4 className="font-serif text-lg font-semibold text-ink">
                Pesan Cepat via WhatsApp
              </h4>
              <p className="text-xs text-ink-muted leading-relaxed">
                Tentukan varian dupa langsung di katalog, harga transparan, dan terhubung seketika ke WhatsApp penjual tanpa ribet registrasi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Warm Editorial Narrative Banner */}
      <section className="rounded-3xl bg-canvas-cream border border-canvas-border p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <h3 className="font-serif text-2xl text-ink font-normal">
            Hadirkan Kedamaian di Ruang Anda
          </h3>
          <p className="text-xs sm:text-sm text-ink-muted max-w-lg leading-relaxed">
            Mulai dari aroma Cendana sakral, Gaharu Kalimantan, hingga wangi floral Jepun Kamboja khas pulau dewata.
          </p>
        </div>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition flex-shrink-0 shadow-xs"
        >
          <span>Lihat Semua Varian</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </div>
  );
}
