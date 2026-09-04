"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnalyticsSummaryResult } from "@/types/fase4";
import {
  Activity,
  Eye,
  BookOpen,
  MessageCircle,
  UserPlus,
  LogIn,
  RotateCcw,
  ShoppingBag,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  Clock,
  Sparkles,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminAnalyticsClientProps {
  initialSummary: AnalyticsSummaryResult;
  currentPeriod: number;
}

export function AdminAnalyticsClient({
  initialSummary,
  currentPeriod,
}: AdminAnalyticsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedPeriod, setSelectedPeriod] = useState<number>(currentPeriod);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  const handlePeriodChange = (days: number) => {
    setSelectedPeriod(days);
    startTransition(() => {
      router.push(`/admin/analytics?period=${days}`);
    });
  };

  const {
    totalEvents,
    catalogViews,
    productViews,
    chatClicks,
    registers,
    logins,
    reorderClicks,
    ordersCreated,
    recentEvents,
  } = initialSummary;

  // Rasio Konversi Dasar
  const chatConversionRate =
    productViews > 0 ? ((chatClicks / productViews) * 100).toFixed(1) : "0.0";
  const orderFromChatRate =
    chatClicks > 0 ? ((ordersCreated / chatClicks) * 100).toFixed(1) : "0.0";

  const getEventBadge = (eventName: string) => {
    switch (eventName) {
      case "product_view":
        return {
          label: "Product View",
          color: "bg-blue-50 text-blue-700 border-blue-200",
          icon: Eye,
        };
      case "catalog_view":
        return {
          label: "Catalog View",
          color: "bg-indigo-50 text-indigo-700 border-indigo-200",
          icon: BookOpen,
        };
      case "chat_click":
        return {
          label: "Chat WhatsApp",
          color: "bg-emerald-50 text-emerald-700 border-emerald-200",
          icon: MessageCircle,
        };
      case "register":
        return {
          label: "Register",
          color: "bg-purple-50 text-purple-700 border-purple-200",
          icon: UserPlus,
        };
      case "login":
        return {
          label: "Login",
          color: "bg-sky-50 text-sky-700 border-sky-200",
          icon: LogIn,
        };
      case "reorder_click":
        return {
          label: "Reorder Click",
          color: "bg-amber-50 text-amber-800 border-amber-200",
          icon: RotateCcw,
        };
      case "order_created":
        return {
          label: "Order Created",
          color: "bg-teal-50 text-teal-800 border-teal-200",
          icon: ShoppingBag,
        };
      default:
        return {
          label: eventName,
          color: "bg-gray-100 text-gray-700 border-gray-200",
          icon: Activity,
        };
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Controls & Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-canvas-border shadow-xs">
        <div>
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <span>Event Tracking Internal (Fase 4 Track B)</span>
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Pelacakan aktivitas pengguna first-party, non-blocking, tanpa pihak ketiga (zero external scripts).
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-1.5 bg-canvas-cream/50 p-1 rounded-xl border border-canvas-border self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-ink-subtle ml-2 mr-1" />
          {[
            { label: "7 Hari", val: 7 },
            { label: "30 Hari", val: 30 },
            { label: "90 Hari", val: 90 },
            { label: "365 Hari", val: 365 },
          ].map((p) => (
            <button
              key={p.val}
              onClick={() => handlePeriodChange(p.val)}
              disabled={isPending}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition",
                selectedPeriod === p.val
                  ? "bg-white text-ink shadow-xs font-semibold"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards Grid (7 Minimum Events + Total) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Events */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium uppercase tracking-wider">Total Event</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {totalEvents.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Aktivitas dalam {selectedPeriod} hari</div>
        </div>

        {/* Catalog Views */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-indigo-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Katalog Dupa</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {catalogViews.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Kunjungan halaman katalog</div>
        </div>

        {/* Product Views */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-blue-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Lihat Produk</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {productViews.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Detail produk dupa dibuka</div>
        </div>

        {/* WhatsApp Chat Clicks */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Chat WhatsApp</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-emerald-600">
            {chatClicks.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Klik pesan dupa via WA</div>
        </div>

        {/* Registers */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-purple-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Pendaftaran</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {registers.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Pelanggan baru terdaftar</div>
        </div>

        {/* Logins */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-sky-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Sesi Masuk</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center">
              <LogIn className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {logins.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Login pelanggan & admin</div>
        </div>

        {/* Reorder Clicks */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Pesan Ulang</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-ink">
            {reorderClicks.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Minat pesan ulang pelanggan</div>
        </div>

        {/* Orders Created */}
        <div className="bg-white p-5 rounded-2xl border border-canvas-border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-teal-700">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">Order Terbit</span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-serif text-primary">
            {ordersCreated.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-ink-muted">Pesanan baru dibuat</div>
        </div>
      </div>

      {/* Funnel & Conversion Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-canvas-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Efektivitas Konversi Chat Dupa</span>
            </h3>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {chatConversionRate}% Konversi
            </span>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Perbandingan antara pengunjung yang membuka rincian dupa ({productViews}) dengan yang menekan tombol chat WhatsApp ({chatClicks}).
          </p>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-medium text-ink mb-1">
                <span>Lihat Produk ({productViews})</span>
                <span>100%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full w-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-ink mb-1">
                <span>Klik WhatsApp ({chatClicks})</span>
                <span>{chatConversionRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, Number(chatConversionRate)))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-ink mb-1">
                <span>Pesanan Dibuat ({ordersCreated})</span>
                <span>{orderFromChatRate}% dari Chat</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, Number(orderFromChatRate)))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Privacy & Safety Guarantee */}
        <div className="bg-canvas-cream/30 p-6 rounded-2xl border border-canvas-border shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <ShieldCheck className="w-5 h-5 text-green-600" />
              <span>Privasi & Sanitasi Data Terjamin</span>
            </div>
            <p className="text-xs text-ink leading-relaxed">
              Sistem analitik ini berjalan secara mandiri di database internal. Tanpa cookies pihak ketiga, tanpa Google Tag Manager, dan tanpa pelacak periklanan eksternal.
            </p>
            <ul className="text-xs text-ink-muted space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                <span>Metadata otomatis membersihkan password, token, dan data pembayaran.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                <span>Eksekusi non-blocking memastikan UX pembeli dupa tidak pernah terganggu.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                <span>Pelacakan minimum mencakup 7 event utama alur katalog dupa manual.</span>
              </li>
            </ul>
          </div>

          <div className="p-3 bg-white rounded-xl border border-canvas-border text-[11px] text-ink-subtle flex items-center gap-2">
            <Info className="w-4 h-4 text-primary flex-shrink-0" />
            <span>Data event disimpan dengan index efisien pada `event_name` dan `created_at`.</span>
          </div>
        </div>
      </div>

      {/* Recent Events Log Table */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-xs overflow-hidden space-y-0">
        <div className="p-5 border-b border-canvas-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>Aktivitas Event Terkini</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Menampilkan hingga 25 event terbaru yang tercatat di sistem.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {recentEvents.length} Item
          </span>
        </div>

        {recentEvents.length === 0 ? (
          <div className="p-12 text-center text-ink-subtle text-xs">
            Belum ada aktivitas event tercatat dalam rentang waktu ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-canvas-cream/50 text-ink-subtle font-semibold border-b border-canvas-border uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Relasi Entitas</th>
                  <th className="py-3 px-4">Metadata</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border">
                {recentEvents.map((evt) => {
                  const badge = getEventBadge(evt.event_name);
                  const Icon = badge.icon;
                  const isExpanded = expandedEventId === evt.id;
                  const metaString = evt.metadata ? JSON.stringify(evt.metadata) : "{}";

                  return (
                    <React.Fragment key={evt.id}>
                      <tr className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 text-ink-muted whitespace-nowrap">
                          {new Date(evt.created_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border",
                              badge.color
                            )}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{badge.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-ink-subtle font-mono text-[11px]">
                          {evt.order_id && (
                            <span className="inline-block mr-2 px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                              Order: {evt.order_id.slice(0, 8)}...
                            </span>
                          )}
                          {evt.product_id && (
                            <span className="inline-block mr-2 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              Prod: {evt.product_id.slice(0, 8)}...
                            </span>
                          )}
                          {evt.user_id && (
                            <span className="inline-block px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                              User: {evt.user_id.slice(0, 8)}...
                            </span>
                          )}
                          {!evt.order_id && !evt.product_id && !evt.user_id && (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-ink font-mono text-[11px] max-w-xs truncate">
                          {metaString !== "{}" ? metaString : <span className="text-slate-400">Tidak ada</span>}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {metaString !== "{}" && (
                            <button
                              onClick={() => setExpandedEventId(isExpanded ? null : evt.id)}
                              className="text-[11px] font-medium text-primary hover:underline"
                            >
                              {isExpanded ? "Tutup" : "Lihat JSON"}
                            </button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50">
                          <td colSpan={5} className="p-4">
                            <div className="bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-xs overflow-x-auto">
                              <pre>{JSON.stringify(evt.metadata, null, 2)}</pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
