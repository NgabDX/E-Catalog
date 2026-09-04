"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Trash2,
  FileText,
  Eye,
  CheckCircle2,
} from "lucide-react";
import { createCmsPage, updateCmsPage, deleteCmsPage } from "@/lib/actions/content";
import { useToast } from "@/components/ui/Toast";

interface PageEditorClientProps {
  initialPage?: {
    id: string;
    title: string;
    slug: string;
    content: string;
    status: string;
  } | null;
  isNew?: boolean;
}

export function PageEditorClient({ initialPage, isNew = false }: PageEditorClientProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isSaving, startSaveTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  const [formData, setFormData] = useState({
    title: initialPage?.title || "",
    slug: initialPage?.slug || "",
    content: initialPage?.content || "",
    status: (initialPage?.status as "draft" | "published") || "published",
  });

  const [previewTab, setPreviewTab] = useState<"write" | "preview">("write");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAutoSlug = () => {
    if (!formData.title) return;
    const generatedSlug = formData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    setFormData((prev) => ({ ...prev, slug: generatedSlug }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startSaveTransition(async () => {
      if (isNew) {
        const res = await createCmsPage(formData);
        if (res.success && res.page) {
          success("Halaman baru berhasil disimpan!");
          router.push(`/admin/content/pages/${res.page.id}/edit`);
        } else {
          error(res.error || "Gagal membuat halaman baru.");
        }
      } else if (initialPage) {
        const res = await updateCmsPage(initialPage.id, formData);
        if (res.success) {
          success("Halaman berhasil diperbarui!");
          router.refresh();
        } else {
          error(res.error || "Gagal memperbarui halaman.");
        }
      }
    });
  };

  const handleDelete = () => {
    if (!initialPage) return;
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus halaman "${formData.title}"? Halaman publik akan kembali ke template standar.`
      )
    ) {
      return;
    }

    startDeleteTransition(async () => {
      const res = await deleteCmsPage(initialPage.id);
      if (res.success) {
        success("Halaman berhasil dihapus.");
        router.push("/admin/content/pages");
      } else {
        error(res.error || "Gagal menghapus halaman.");
      }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header and Back Button */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/content/pages"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Halaman</span>
        </Link>

        {!isNew && initialPage && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isDeleting ? "Menghapus..." : "Hapus Halaman"}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-canvas-border shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Judul Halaman <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                onBlur={handleAutoSlug}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                placeholder="Contoh: Panduan Pemesanan Dupa"
              />
            </div>

            {/* Slug */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Slug URL <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2.5 rounded-l-xl bg-canvas-cream border border-r-0 border-canvas-border text-xs text-ink-subtle font-mono">
                  /
                </span>
                <input
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-r-xl border border-canvas-border text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder="cara-pesan"
                />
              </div>
              <p className="text-[11px] text-ink-subtle">
                Gunakan huruf kecil dan tanda hubung, contoh: cara-pesan, kontak
              </p>
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Status Tayang <span className="text-red-500">*</span>
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary bg-white"
              >
                <option value="published">Tayang (Published)</option>
                <option value="draft">Konsep (Draft - Disembunyikan)</option>
              </select>
            </div>
          </div>

          {/* Content with Write / Preview Tabs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-ink">
                Isi Konten Halaman <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1 bg-canvas-cream p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewTab("write")}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    previewTab === "write"
                      ? "bg-white text-ink shadow-xs"
                      : "text-ink-subtle hover:text-ink"
                  }`}
                >
                  Tulis
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("preview")}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    previewTab === "preview"
                      ? "bg-white text-ink shadow-xs"
                      : "text-ink-subtle hover:text-ink"
                  }`}
                >
                  Pratinjau
                </button>
              </div>
            </div>

            {previewTab === "write" ? (
              <textarea
                name="content"
                value={formData.content}
                onChange={handleChange}
                rows={12}
                required
                className="w-full p-4 rounded-2xl border border-canvas-border text-xs leading-relaxed font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Tuliskan isi informasi panduan, syarat pemesanan, atau kontak usaha..."
              />
            ) : (
              <div className="w-full p-6 rounded-2xl border border-canvas-border bg-canvas-cream/40 min-h-[300px] text-xs text-ink leading-relaxed whitespace-pre-wrap">
                {formData.content || (
                  <span className="text-ink-subtle italic">Belum ada konten untuk ditampilkan.</span>
                )}
              </div>
            )}
            <p className="text-[11px] text-ink-subtle">
              Mendukung teks terstruktur, paragraf terpisah baris, dan penomoran langkah.
            </p>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? "Menyimpan..." : isNew ? "Buat Halaman" : "Simpan Perubahan"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
