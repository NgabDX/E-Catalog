"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Category } from "@prisma/client";
import { ProductWithRelations } from "@/types";
import { createProduct, updateProduct } from "@/lib/actions/product";
import { uploadProductImage } from "@/lib/actions/storage";
import { useToast } from "@/components/ui/Toast";
import { slugify, cn } from "@/lib/utils";
import {
  Upload,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Plus,
  Star,
  Eye,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface ProductFormProps {
  categories: Category[];
  initialData?: ProductWithRelations | null;
}

export function ProductForm({ categories, initialData }: ProductFormProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  // Basic Info States
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [categoryId, setCategoryId] = useState(initialData?.category_id || (categories[0]?.id || ""));
  const [shortDesc, setShortDesc] = useState(initialData?.short_description || "");
  const [desc, setDesc] = useState(initialData?.description || "");

  // Aromatherapic Notes
  const [topNote, setTopNote] = useState(initialData?.top_note || "");
  const [middleNote, setMiddleNote] = useState(initialData?.middle_note || "");
  const [baseNote, setBaseNote] = useState(initialData?.base_note || "");
  const [usageSuggestion, setUsageSuggestion] = useState(initialData?.usage_suggestion || "");

  // Status flags
  const [isFeatured, setIsFeatured] = useState(initialData?.is_featured ?? false);
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

  // Images State
  const [images, setImages] = useState<
    Array<{
      id?: string;
      url: string;
      storage_path?: string | null;
      alt_text?: string | null;
      sort_order: number;
      is_primary: boolean;
    }>
  >(
    initialData?.images?.map((img, idx) => ({
      id: img.id,
      url: img.url,
      storage_path: img.storage_path,
      alt_text: img.alt_text,
      sort_order: img.sort_order ?? idx,
      is_primary: img.is_primary ?? idx === 0,
    })) || []
  );

  // Variants State
  const [variants, setVariants] = useState<
    Array<{
      id?: string;
      name: string;
      sku?: string | null;
      price: number;
      stock: number;
      low_stock_threshold: number;
      is_active: boolean;
      sort_order: number;
    }>
  >(
    initialData?.variants?.map((v, idx) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      low_stock_threshold: v.low_stock_threshold ?? 0,
      is_active: v.is_active,
      sort_order: v.sort_order ?? idx,
    })) || [
      { name: "Isi 20 Batang", sku: "", price: 35000, stock: 50, low_stock_threshold: 0, is_active: true, sort_order: 0 },
      { name: "Isi 50 Batang", sku: "", price: 75000, stock: 30, low_stock_threshold: 0, is_active: true, sort_order: 1 },
    ]
  );

  const [isUploading, setIsUploading] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!initialData) {
      setSlug(slugify(val));
    }
  };

  // Image Upload Handler
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > 8) {
      error("Maksimal 8 gambar per produk.");
      return;
    }

    setIsUploading(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append("file", file);

      const res = await uploadProductImage(formData);
      if (res.success && res.url) {
        setImages((prev) => [
          ...prev,
          {
            url: res.url,
            storage_path: res.storage_path,
            alt_text: name || "Gambar produk dupa",
            sort_order: prev.length,
            is_primary: prev.length === 0, // Gambar pertama jadi primary
          },
        ]);
      } else {
        error(res.error || "Gagal mengunggah beberapa gambar.");
      }
    }
    setIsUploading(false);
    e.target.value = "";
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => {
      const updated = prev.filter((_, idx) => idx !== index);
      if (updated.length > 0 && !updated.some((img) => img.is_primary)) {
        updated[0].is_primary = true;
      }
      return updated.map((img, idx) => ({ ...img, sort_order: idx }));
    });
  };

  const handleSetPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, idx) => ({
        ...img,
        is_primary: idx === index,
      }))
    );
  };

  // Reorder Images (Pindah Kiri / Kanan)
  const handleMoveImage = (index: number, direction: "left" | "right") => {
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    setImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy.map((img, idx) => ({ ...img, sort_order: idx }));
    });
  };

  // Variant Handlers
  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        name: `Varian Baru ${prev.length + 1}`,
        sku: "",
        price: 50000,
        stock: 20,
        low_stock_threshold: 0,
        is_active: true,
        sort_order: prev.length,
      },
    ]);
  };

  const handleUpdateVariant = (index: number, field: string, value: any) => {
    setVariants((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, [field]: value } : v))
    );
  };

  const handleRemoveVariant = (index: number) => {
    if (variants.length <= 1) {
      error("Minimal harus menyisakan 1 varian.");
      return;
    }
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validasi Aturan Bisnis di Sisi Client:
    if (isActive) {
      if (images.length === 0) {
        error("Produk aktif wajib memiliki minimal 1 gambar!");
        return;
      }
      const activeVars = variants.filter((v) => v.is_active);
      if (activeVars.length === 0) {
        error("Produk aktif wajib memiliki minimal 1 varian aktif!");
        return;
      }
      const hasValidPrice = activeVars.some((v) => v.price > 0);
      if (!hasValidPrice) {
        error("Varian aktif harus memiliki harga lebih dari Rp 0!");
        return;
      }
    }

    startTransition(async () => {
      const payload = {
        name,
        slug,
        category_id: categoryId,
        short_description: shortDesc || null,
        description: desc,
        top_note: topNote || null,
        middle_note: middleNote || null,
        base_note: baseNote || null,
        usage_suggestion: usageSuggestion || null,
        is_featured: isFeatured,
        is_active: isActive,
        images,
        variants,
      };

      if (initialData) {
        const res = await updateProduct(initialData.id, payload);
        if (res.success) {
          success("Produk berhasil diperbarui!");
          router.push("/admin/products");
          router.refresh();
        } else {
          error(res.error || "Gagal memperbarui produk.");
        }
      } else {
        const res = await createProduct(payload);
        if (res.success) {
          success("Produk baru berhasil disimpan!");
          router.push("/admin/products");
          router.refresh();
        } else {
          error(res.error || "Gagal menyimpan produk baru.");
        }
      }
    });
  };

  const lowStockAlerts = variants.filter(
    (v) => (v.low_stock_threshold ?? 0) > 0 && v.stock <= (v.low_stock_threshold ?? 0)
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl pb-16">
      {/* Low Stock Warning Banner for Product Detail */}
      {lowStockAlerts.length > 0 && (
        <div className="p-5 rounded-3xl bg-amber-50 border border-amber-300 text-amber-900 shadow-xs space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <h4 className="font-semibold text-sm">
              Peringatan Inventaris: Stok Varian Menipis
            </h4>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            Satu atau lebih varian dari produk dupa ini berada pada atau di bawah ambang batas minimum stok yang telah ditentukan.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {lowStockAlerts.map((v, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-medium shadow-2xs"
              >
                <span className="font-semibold">{v.name}:</span>
                <span className="text-red-700 font-bold">{v.stock} pcs tersisa</span>
                <span className="text-ink-subtle text-[11px]">(ambang batas: {v.low_stock_threshold} pcs)</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 1. Informasi Pokok */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <h3 className="text-base font-serif font-semibold text-ink border-b border-canvas-border pb-3">
          1. Informasi Utama Produk
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Nama Produk Dupa *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Contoh: Dupa Gaharu Buana Super Dingin"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Slug URL (Unik) *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="contoh: dupa-gaharu-buana-super-dingin"
              className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Kategori Aroma *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-canvas-border bg-white focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Deskripsi Singkat (Ringkasan Katalog)
            </label>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Aroma gaharu murni Kalimantan dengan abu dingin yang lembut dan menenangkan..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Deskripsi Lengkap Produk *
            </label>
            <textarea
              rows={4}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Jelaskan kualitas dupa, komposisi kayu, keunggulan abu dingin, dan manfaat persembahyangannya..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* 2. Profil Aroma & Spesifikasi */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <h3 className="text-base font-serif font-semibold text-ink border-b border-canvas-border pb-3">
          2. Profil Aroma & Saran Penggunaan (Opsional)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Top Note
            </label>
            <input
              type="text"
              value={topNote}
              onChange={(e) => setTopNote(e.target.value)}
              placeholder="Contoh: Fresh herbal, citrus lembut"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Middle Note
            </label>
            <input
              type="text"
              value={middleNote}
              onChange={(e) => setMiddleNote(e.target.value)}
              placeholder="Contoh: Manis kayu gaharu alami"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Base Note
            </label>
            <input
              type="text"
              value={baseNote}
              onChange={(e) => setBaseNote(e.target.value)}
              placeholder="Contoh: Amber hangat, rempah bali"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="space-y-1 sm:col-span-3">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Saran Penggunaan
            </label>
            <input
              type="text"
              value={usageSuggestion}
              onChange={(e) => setUsageSuggestion(e.target.value)}
              placeholder="Contoh: Sangat cocok untuk piodalan, meditasi malam, dan wewangian ruang tamu"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* 3. Galeri Gambar (Upload, Hapus, Urutkan & Foto Utama) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <div>
            <h3 className="text-base font-serif font-semibold text-ink">
              3. Foto Gambar Produk
            </h3>
            <p className="text-xs text-ink-subtle">
              Maks 8 gambar (JPG, PNG, WebP &le; 2MB). Atur urutan dengan tombol panah dan tentukan foto utama.
            </p>
          </div>
        </div>

        {/* Image Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {images.map((img, idx) => (
            <div
              key={idx}
              className="relative aspect-square rounded-2xl overflow-hidden bg-canvas-cream border border-canvas-border group"
            >
              <Image src={img.url} alt={img.alt_text || "Foto Dupa"} fill className="object-cover" />

              {/* Primary badge */}
              {img.is_primary && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary text-white flex items-center gap-1 shadow-xs z-10">
                  <Star className="w-2.5 h-2.5 fill-current" /> Utama
                </span>
              )}

              {/* Overlay Actions */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center gap-2 p-2">
                <div className="flex items-center gap-1.5">
                  {/* Panah Reorder */}
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => handleMoveImage(idx, "left")}
                      className="p-1.5 rounded-lg bg-white/90 text-ink hover:bg-white"
                      title="Geser ke Kiri (Sebelumnya)"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {idx < images.length - 1 && (
                    <button
                      type="button"
                      onClick={() => handleMoveImage(idx, "right")}
                      className="p-1.5 rounded-lg bg-white/90 text-ink hover:bg-white"
                      title="Geser ke Kanan (Berikutnya)"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {!img.is_primary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryImage(idx)}
                      className="p-1.5 rounded-lg bg-white/90 text-ink hover:bg-white text-xs"
                      title="Jadikan Foto Utama"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs"
                    title="Hapus Gambar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Upload Button Box */}
          {images.length < 8 && (
            <label className="aspect-square rounded-2xl border-2 border-dashed border-canvas-border hover:border-primary/60 bg-canvas-cream/50 hover:bg-canvas-cream cursor-pointer flex flex-col items-center justify-center p-4 text-center transition">
              <Upload className="w-6 h-6 text-primary mb-1" />
              <span className="text-xs font-medium text-ink">
                {isUploading ? "Mengunggah..." : "Unggah Gambar"}
              </span>
              <span className="text-[10px] text-ink-subtle mt-0.5">JPG, PNG, WebP</span>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageFileChange}
                disabled={isUploading}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* 4. Kelola Varian Ukuran & Harga */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <div>
            <h3 className="text-base font-serif font-semibold text-ink">
              4. Varian Ukuran, Harga & Stok
            </h3>
            <p className="text-xs text-ink-subtle">
              Atur nama varian (cth: Isi 20, Isi 50), harga IDR, stok fisik, dan status aktif varian.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddVariant}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas-cream hover:bg-canvas-surface text-ink text-xs font-medium border border-canvas-border transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Varian</span>
          </button>
        </div>

        <div className="space-y-3">
          {variants.map((v, idx) => {
            const isLowStock =
              (v.low_stock_threshold ?? 0) > 0 && v.stock <= (v.low_stock_threshold ?? 0);

            return (
              <div
                key={idx}
                className={cn(
                  "p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-12 gap-3 items-center transition",
                  isLowStock
                    ? "border-amber-300 bg-amber-50/50 shadow-2xs"
                    : "border-canvas-border bg-canvas-cream/30"
                )}
              >
                <div className="sm:col-span-3">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="block text-[10px] font-semibold text-ink-subtle uppercase">
                      Nama Varian / Ukuran
                    </label>
                    {isLowStock && (
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">
                        Stok Menipis
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={v.name}
                    onChange={(e) => handleUpdateVariant(idx, "name", e.target.value)}
                    placeholder="Contoh: Isi 50 Batang"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-canvas-border bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase mb-0.5">
                    SKU (Opsional)
                  </label>
                  <input
                    type="text"
                    value={v.sku || ""}
                    onChange={(e) => handleUpdateVariant(idx, "sku", e.target.value)}
                    placeholder="GH-50"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-canvas-border bg-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase mb-0.5">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={v.price}
                    onChange={(e) => handleUpdateVariant(idx, "price", parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-canvas-border bg-white font-semibold text-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase mb-0.5">
                    Stok (Pcs)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={v.stock}
                    onChange={(e) => handleUpdateVariant(idx, "stock", parseInt(e.target.value, 10) || 0)}
                    className={cn(
                      "w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white font-medium",
                      isLowStock ? "border-amber-400 text-red-600 font-bold" : "border-canvas-border"
                    )}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    className="block text-[10px] font-semibold text-ink-subtle uppercase mb-0.5"
                    title="Peringatan aktif jika stok <= batas ini. 0 = Tanpa alert."
                  >
                    Batas Min. (Alert)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.low_stock_threshold ?? 0}
                    onChange={(e) =>
                      handleUpdateVariant(
                        idx,
                        "low_stock_threshold",
                        parseInt(e.target.value, 10) || 0
                      )
                    }
                    placeholder="0 (Tanpa Alert)"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-canvas-border bg-white"
                  />
                </div>

                <div className="sm:col-span-1 flex items-center justify-end gap-1.5 pt-3 sm:pt-0">
                  <label className="flex items-center gap-1 text-[11px] cursor-pointer" title="Status Aktif Varian">
                    <input
                      type="checkbox"
                      checked={v.is_active}
                      onChange={(e) => handleUpdateVariant(idx, "is_active", e.target.checked)}
                      className="w-3.5 h-3.5 text-primary rounded"
                    />
                    <span>Aktif</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(idx)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Hapus Varian"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Pengaturan Status Produk & Publikasi */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <h3 className="text-base font-serif font-semibold text-ink border-b border-canvas-border pb-3">
          5. Status Publikasi Produk
        </h3>

        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3 rounded-2xl border border-canvas-border bg-canvas-cream/20 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 text-primary rounded"
            />
            <div>
              <span className="text-xs font-semibold text-ink block">
                Status Produk Aktif (Tampil di Katalog Publik)
              </span>
              <span className="text-[11px] text-ink-subtle">
                Bila tidak dicentang, produk bersifat nonaktif/soft deactivate (hanya terlihat oleh admin).
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-2xl border border-canvas-border bg-canvas-cream/20 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 text-primary rounded"
            />
            <div>
              <span className="text-xs font-semibold text-ink block">
                Jadikan Produk Unggulan
              </span>
              <span className="text-[11px] text-ink-subtle">
                Produk unggulan akan disorot pada halaman beranda utama.
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Tombol Aksi Simpan */}
      <div className="flex items-center justify-between gap-4 pt-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 rounded-xl border border-canvas-border text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
        >
          Kembali
        </button>

        <button
          type="submit"
          disabled={isPending || isUploading}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-sm disabled:opacity-50"
        >
          {isPending ? "Menyimpan Produk..." : initialData ? "Perbarui Produk" : "Publikasikan Produk"}
        </button>
      </div>
    </form>
  );
}
