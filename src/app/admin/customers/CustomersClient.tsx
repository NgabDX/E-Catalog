"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, User, Phone, Mail, Package, Eye } from "lucide-react";

interface CustomersClientProps {
  initialCustomers: any[];
}

export function CustomersClient({ initialCustomers }: CustomersClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") || "";
  const [search, setSearch] = useState(currentQ);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (search.trim()) {
      params.set("q", search.trim());
    } else {
      params.delete("q");
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau no WhatsApp..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
        </form>

        <span className="text-xs text-ink-subtle">
          Total: {initialCustomers.length} pelanggan terdaftar
        </span>
      </div>

      {/* Table Data */}
      <div className="bg-white rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-cream/70 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-3.5">Pelanggan</th>
                <th className="px-6 py-3.5">Kontak WhatsApp</th>
                <th className="px-6 py-3.5">Total Pesanan</th>
                <th className="px-6 py-3.5">Terdaftar Sejak</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {initialCustomers.map((cust) => (
                <tr key={cust.id} className="hover:bg-canvas-cream/30 transition">
                  <td className="px-6 py-4">
                    <div className="font-medium text-ink text-sm flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <span>{cust.full_name}</span>
                    </div>
                    <div className="text-[11px] text-ink-subtle pl-5.5">{cust.email}</div>
                  </td>

                  <td className="px-6 py-4 text-ink-muted font-mono">
                    {cust.whatsapp_number || "-"}
                  </td>

                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <Package className="w-3.5 h-3.5" />
                      <span>{cust._count?.orders || 0} pesanan</span>
                    </span>
                  </td>

                  <td className="px-6 py-4 text-ink-subtle">
                    {new Date(cust.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/admin/customers/${cust.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink text-xs font-medium transition"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Detail</span>
                    </Link>
                  </td>
                </tr>
              ))}

              {initialCustomers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-ink-subtle">
                    Tidak ada pelanggan yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
