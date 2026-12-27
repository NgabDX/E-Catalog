"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import {
  Handshake,
  Search,
  Store,
  MapPin,
  Calendar,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
} from "lucide-react";

interface NegotiationItem {
  id: string;
  ticket_number: string;
  access_token: string;
  shop_name: string;
  pic_name: string;
  whatsapp_number: string;
  regency: string;
  total_weight_kg: number;
  requested_price_per_kg: number;
  original_system_price_per_kg: number;
  offered_price_per_kg?: number | null;
  status: string;
  created_at: Date | string;
  items: Array<{
    id: string;
    product_name: string;
    aroma_name: string;
    quantity_kg: number;
  }>;
}

interface Props {
  initialNegotiations: NegotiationItem[];
}

export function NegotiationsListClient({ initialNegotiations }: Props) {
  const [negotiations, setNegotiations] = useState<NegotiationItem[]>(initialNegotiations);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const filtered = negotiations.filter((nego) => {
    const matchesStatus = selectedStatus === "all" || nego.status === selectedStatus;
    const matchesQuery =
      searchQuery.trim() === "" ||
      nego.ticket_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nego.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nego.pic_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nego.whatsapp_number.includes(searchQuery) ||
      nego.regency.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
            <Clock className="w-3 h-3" />
            <span>Menunggu Respon</span>
          </span>
        );
      case "counter_offered":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold">
            <MessageSquare className="w-3 h-3" />
            <span>Tawaran Balik Terkirim</span>
          </span>
        );
      case "accepted":
      case "converted_to_order":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
            <CheckCircle2 className="w-3 h-3" />
            <span>Deal & Diterbitkan Order</span>
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200 text-[11px] font-bold">
            <XCircle className="w-3 h-3" />
            <span>Ditolak</span>
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-canvas-border">
        <div>
          <div className="flex items-center gap-2">
            <Handshake className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-serif font-bold text-ink">
              Pusat Negosiasi & Penawaran Grosir B2B
            </h1>
          </div>
          <p className="text-xs text-ink-muted mt-1">
            Kelola pengajuan tawar-menawar harga dari toko lokal, periksa margin HPP pabrik, dan kirim tawaran balik (counter-offer).
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-canvas-card rounded-2xl border border-canvas-border p-4 flex flex-col sm:flex-row items-center gap-3 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-shade-40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor tiket, nama toko, PIC, atau kabupaten di Bali..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light focus:outline-none focus:border-primary"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full sm:w-48 px-3 py-2 text-xs rounded-xl border border-canvas-border bg-canvas-light font-medium focus:outline-none focus:border-primary"
          >
            <option value="all">Semua Status Tiket</option>
            <option value="pending">Menunggu Respon (Pending)</option>
            <option value="counter_offered">Tawaran Balik Terkirim</option>
            <option value="accepted">Deal (Disetujui)</option>
            <option value="rejected">Ditolak</option>
          </select>
        </div>
      </div>

      {/* Negotiations List Table */}
      <div className="bg-canvas-card rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Handshake className="w-10 h-10 text-shade-30 mx-auto" />
            <p className="font-serif font-bold text-ink text-base">Belum Ada Tiket Negosiasi</p>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              Ketika ada toko lokal di Bali yang mengajukan penawaran harga grosir via halaman katalog `/grosir`, tiketnya akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas-light text-ink-subtle uppercase text-[10px] font-bold tracking-wider border-b border-canvas-border">
                <tr>
                  <th className="px-6 py-3.5">Tiket & Toko Pembeli</th>
                  <th className="px-6 py-3.5">Lokasi Bali</th>
                  <th className="px-6 py-3.5">Total Volume</th>
                  <th className="px-6 py-3.5">Harga Normal vs Tawaran Toko</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border">
                {filtered.map((nego) => (
                  <tr key={nego.id} className="hover:bg-canvas-light/50 transition">
                    {/* Ticket & Shop */}
                    <td className="px-6 py-4 space-y-1">
                      <div className="font-mono font-bold text-primary text-xs">
                        {nego.ticket_number}
                      </div>
                      <div className="font-semibold text-ink flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-ink-subtle" />
                        <span>{nego.shop_name}</span>
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        PIC: {nego.pic_name} ({nego.whatsapp_number})
                      </div>
                    </td>

                    {/* Regency */}
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1 text-ink font-medium">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        <span>{nego.regency}</span>
                      </div>
                    </td>

                    {/* Volume */}
                    <td className="px-6 py-4 font-bold text-ink text-sm">
                      {nego.total_weight_kg} Kg
                      <div className="text-[10px] text-ink-subtle font-normal">
                        {nego.items.length} jenis aroma
                      </div>
                    </td>

                    {/* Price Comparison */}
                    <td className="px-6 py-4 space-y-0.5">
                      <div className="text-[11px] text-ink-subtle line-through">
                        Normal: {formatRupiah(nego.original_system_price_per_kg)}/kg
                      </div>
                      <div className="font-bold text-emerald-700 text-sm">
                        Tawaran: {formatRupiah(nego.requested_price_per_kg)}/kg
                      </div>
                      {nego.offered_price_per_kg && (
                        <div className="text-[11px] text-blue-700 font-semibold">
                          Counter: {formatRupiah(nego.offered_price_per_kg)}/kg
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      {getStatusBadge(nego.status)}
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/negotiations/${nego.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
                      >
                        <span>Tinjau & Respon</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
