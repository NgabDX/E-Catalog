"use client";

import React, { useState, useTransition } from "react";
import { CategoryWithCount } from "@/types";
import { createCategory, updateCategory, toggleCategoryStatus } from "@/lib/actions/category";
import { useToast } from "@/components/ui/Toast";
import { Plus, Edit2, CheckCircle2, XCircle, Search } from "lucide-react";
import { slugify } from "@/lib/utils";

interface CategoriesClientProps {
  initialCategories: CategoryWithCount[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");

  // State Modal Form Tambah/Edit
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryWithCount | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setName("");
    setSlug("");
    setDescription("");
    setIsActive(true);
    setIsOpenModal(true);
  };

  const handleOpenEdit = (cat: CategoryWithCount) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setIsActive(cat.is_active);
    setIsOpenModal(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(slugify(val));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (editingCategory) {
        const res = await updateCategory(editingCategory.id, {
          name,
          slug,
          description,
          is_active: isActive,
        });
        if (res.success) {
          success("Kategori berhasil diperbarui!");
          setIsOpenModal(false);
          setCategories((prev) =>
            prev.map((c) =>
              c.id === editingCategory.id
                ? { ...c, name, slug, description, is_active: isActive }
                : c
            )
          );
        } else {
          error(res.error || "Gagal memperbarui kategori.");
        }
      } else {
        const res = await createCategory({
          name,
          slug,
          description,
          is_active: isActive,
        });
        if (res.success) {
          success("Kategori baru berhasil ditambahkan!");
          setIsOpenModal(false);
          // Auto refresh halaman
          window.location.reload();
        } else {
          error(res.error || "Gagal menambah kategori.");
        }
      }
    });
  };

  const handleToggle = async (cat: CategoryWithCount) => {
    const newStatus = !cat.is_active;
    startTransition(async () => {
      const res = await toggleCategoryStatus(cat.id, newStatus);
      if (res.success) {
        success(`Kategori sekarang ${newStatus ? "Aktif" : "Nonaktif"}`);
        setCategories((prev) =>
          prev.map((c) => (c.id === cat.id ? { ...c, is_active: newStatus } : c))
        );
      } else {
        error(res.error || "Gagal mengubah status kategori.");
      }
    });
  };

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kategori..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {/* Table Data */}
      <div className="bg-white rounded-2xl border border-canvas-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-cream/70 border-b border-canvas-border text-ink-muted uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-3.5">Nama Kategori</th>
                <th className="px-6 py-3.5">Slug URL</th>
                <th className="px-6 py-3.5">Total Produk</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {filteredCategories.map((cat) => (
                <tr key={cat.id} className="hover:bg-canvas-cream/30 transition">
                  <td className="px-6 py-4 font-medium text-ink">
                    <div>{cat.name}</div>
                    {cat.description && (
                      <div className="text-[11px] text-ink-subtle truncate max-w-xs">
                        {cat.description}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-ink-subtle font-mono text-[11px]">
                    {cat.slug}
                  </td>
                  <td className="px-6 py-4 text-ink-muted">
                    {cat._count?.products || 0} produk
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggle(cat)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1.5 focus:outline-none"
                    >
                      {cat.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700 border border-green-200">
                          <CheckCircle2 className="w-3 h-3" /> Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
                          <XCircle className="w-3 h-3" /> Nonaktif
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleOpenEdit(cat)}
                      className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-muted hover:text-ink transition"
                      title="Edit Kategori"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredCategories.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-ink-subtle">
                    Tidak ada kategori yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Dialog Form */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-canvas-border shadow-xl space-y-4">
            <h3 className="font-serif font-semibold text-lg text-ink">
              {editingCategory ? "Edit Kategori" : "Tambah Kategori Baru"}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink-muted">
                  Nama Kategori *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Contoh: Cendana Asli Bali"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink-muted">
                  Slug URL *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="contoh: cendana-asli-bali"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink-muted">
                  Deskripsi Kategori (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsi aroma atau peruntukan dupa..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="category_active"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-primary rounded"
                />
                <label htmlFor="category_active" className="text-xs font-medium text-ink">
                  Kategori Aktif (Tampil di Katalog)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-canvas-border">
                <button
                  type="button"
                  onClick={() => setIsOpenModal(false)}
                  className="px-4 py-2 rounded-xl border border-canvas-border text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition disabled:opacity-50"
                >
                  {isPending ? "Menyimpan..." : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
