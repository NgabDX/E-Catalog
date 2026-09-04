import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getAllPagesAdmin } from "@/lib/actions/content";
import Link from "next/link";
import {
  FileText,
  Plus,
  ExternalLink,
  Edit,
  CheckCircle2,
  Clock,
  HelpCircle,
} from "lucide-react";

export default async function AdminContentPagesPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const pages = await getAllPagesAdmin();

  return (
    <div>
      <AdminHeader
        title="Pengelolaan Konten CMS"
        description="Kelola halaman statis toko seperti Panduan Cara Pesan, Kontak Kami, dan Tanya Jawab (FAQ)."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-8 space-y-6 max-w-6xl">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-canvas-border pb-3">
          <Link
            href="/admin/content/pages"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-xs"
          >
            <FileText className="w-4 h-4" />
            <span>Halaman Statis</span>
          </Link>
          <Link
            href="/admin/content/faqs"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-ink-muted hover:text-ink hover:bg-canvas-cream text-xs font-medium transition"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Tanya Jawab (FAQ)</span>
          </Link>
        </div>

        {/* Action Header */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-ink-subtle">
            Halaman publik akan otomatis memuat konten dari database bila tersedia.
          </p>
          <Link
            href="/admin/content/pages/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Halaman Baru</span>
          </Link>
        </div>

        {/* Pages Table */}
        <div className="rounded-3xl bg-white border border-canvas-border shadow-xs overflow-hidden">
          {pages.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <FileText className="w-10 h-10 text-ink-subtle mx-auto" />
              <div className="text-sm font-semibold text-ink">Belum Ada Halaman di Database</div>
              <p className="text-xs text-ink-subtle max-w-md mx-auto">
                Halaman publik seperti /cara-pesan dan /kontak saat ini menggunakan teks editorial standar sistem. Buat halaman baru untuk mengkustomisasinya.
              </p>
              <Link
                href="/admin/content/pages/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Halaman Pertama</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-canvas-cream/50 border-b border-canvas-border text-[11px] font-semibold text-ink-subtle uppercase">
                    <th className="px-6 py-4">Judul Halaman</th>
                    <th className="px-6 py-4">Slug URL</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Terakhir Diubah</th>
                    <th className="px-6 py-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {pages.map((p) => (
                    <tr key={p.id} className="hover:bg-canvas-cream/30 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-ink text-sm font-serif">
                          {p.title}
                        </div>
                        <div className="text-[11px] text-ink-subtle line-clamp-1 mt-0.5">
                          {p.content.slice(0, 90)}...
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-primary">
                        /{p.slug}
                      </td>
                      <td className="px-6 py-4">
                        {p.status === "published" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="w-3 h-3" /> Tayang
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Draft
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-ink-subtle">
                        {new Date(p.updated_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/${p.slug}`}
                            target="_blank"
                            className="p-2 rounded-xl text-ink-subtle hover:text-ink hover:bg-canvas-cream transition"
                            title="Lihat Halaman Publik"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/admin/content/pages/${p.id}/edit`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-canvas-border text-xs font-medium text-ink hover:bg-canvas-cream transition"
                          >
                            <Edit className="w-3.5 h-3.5 text-primary" />
                            <span>Edit</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
