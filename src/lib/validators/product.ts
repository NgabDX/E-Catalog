import { z } from "zod";

export const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Nama varian wajib diisi"),
  sku: z.string().optional().nullable(),
  price: z.coerce.number().min(0, "Harga minimal Rp 0"),
  stock: z.coerce.number().int().min(0, "Stok minimal 0"),
  low_stock_threshold: z.coerce.number().int().min(0, "Ambang batas stok minimal 0").default(0),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
});

export const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().url("URL gambar tidak valid"),
  storage_path: z.string().optional().nullable(),
  alt_text: z.string().optional().nullable(),
  sort_order: z.coerce.number().int().default(0),
  is_primary: z.boolean().default(false),
});

export const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Nama produk minimal 2 karakter"),
  slug: z.string().min(2, "Slug minimal 2 karakter").regex(/^[a-z0-9-]+$/, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-)"),
  category_id: z.string().min(1, "Kategori wajib dipilih"),
  short_description: z.string().optional().nullable(),
  description: z.string().min(5, "Deskripsi lengkap produk wajib diisi minimal 5 karakter"),
  top_note: z.string().optional().nullable(),
  middle_note: z.string().optional().nullable(),
  base_note: z.string().optional().nullable(),
  specifications: z.any().optional().nullable(),
  usage_suggestion: z.string().optional().nullable(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  variants: z.array(variantSchema).default([]),
  images: z.array(imageSchema).default([]),
}).refine((data) => {
  // Aturan bisnis: Jika produk aktif, harus memiliki minimal 1 gambar dan minimal 1 varian aktif dengan harga > 0
  if (data.is_active) {
    if (!data.images || data.images.length === 0) {
      return false;
    }
    const activeVariants = (data.variants || []).filter((v) => v.is_active);
    if (activeVariants.length === 0) {
      return false;
    }
    const hasValidPrice = activeVariants.some((v) => v.price > 0);
    if (!hasValidPrice) {
      return false;
    }
  }
  return true;
}, {
  message: "Produk aktif wajib memiliki minimal 1 gambar dan minimal 1 varian aktif dengan harga lebih dari 0",
  path: ["is_active"],
});

export type ProductFormValues = z.infer<typeof productSchema>;
export type VariantFormValues = z.infer<typeof variantSchema>;
export type ImageFormValues = z.infer<typeof imageSchema>;
