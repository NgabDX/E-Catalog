"use server";

import { prisma } from "@/lib/prisma/client";
import { productSchema, ProductFormValues } from "@/lib/validators/product";
import { verifyAdminSession } from "./auth";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {}
}

export async function getAdminProducts(params?: {
  q?: string;
  status?: "all" | "active" | "inactive";
  categoryId?: string;
  lowStockOnly?: boolean;
  page?: number;
  limit?: number;
}) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  const page = params?.page || 1;
  const limit = params?.limit || 10;
  const skip = (page - 1) * limit;

  const where: any = {};

  if (params?.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { slug: { contains: params.q, mode: "insensitive" } },
    ];
  }

  if (params?.status === "active") {
    where.is_active = true;
  } else if (params?.status === "inactive") {
    where.is_active = false;
  }

  if (params?.categoryId && params.categoryId !== "all") {
    where.category_id = params.categoryId;
  }

  if (params?.lowStockOnly) {
    // Cari varian yang memiliki ambang batas > 0 dan stok <= low_stock_threshold
    const candidateVariants = await prisma.productVariant.findMany({
      where: {
        low_stock_threshold: { gt: 0 },
        is_active: true,
      },
      select: {
        product_id: true,
        stock: true,
        low_stock_threshold: true,
      },
    });

    const lowStockProductIds = Array.from(
      new Set(
        candidateVariants
          .filter((v) => v.stock <= v.low_stock_threshold)
          .map((v) => v.product_id)
      )
    );

    where.id = { in: lowStockProductIds };
  }

    try {
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: "desc" },
          include: {
            category: true,
            images: {
              orderBy: { sort_order: "asc" },
            },
            variants: {
              orderBy: { sort_order: "asc" },
            },
          },
        }),
        prisma.product.count({ where }),
      ]);

      return {
        products,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      };
  } catch {
    return {
      products: [],
      total: 0,
      page: 1,
      totalPages: 1,
    };
  }
}



export async function getAdminProductById(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  return await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: {
        orderBy: { sort_order: "asc" },
      },
      variants: {
        orderBy: { sort_order: "asc" },
      },
    },
  });
}

export async function createProduct(input: ProductFormValues) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { variants, images, ...productData } = parsed.data;

  try {
    const existing = await prisma.product.findUnique({
      where: { slug: productData.slug },
    });

    if (existing) {
      return { success: false, error: "Slug produk sudah digunakan. Silakan gunakan slug lain." };
    }

    const created = await prisma.product.create({
      data: {
        ...productData,
        images: {
          create: images.map((img, idx) => ({
            url: img.url,
            storage_path: img.storage_path || null,
            alt_text: img.alt_text || productData.name,
            sort_order: img.sort_order ?? idx,
            is_primary: idx === 0 || img.is_primary,
          })),
        },
        variants: {
          create: variants.map((v, idx) => ({
            name: v.name,
            sku: v.sku || null,
            price: v.price,
            stock: v.stock,
            low_stock_threshold: v.low_stock_threshold ?? 0,
            is_active: v.is_active ?? true,
            sort_order: v.sort_order ?? idx,
          })),
        },
      },
    });

    safeRevalidate("/admin/products");
    safeRevalidate("/katalog");
    safeRevalidate("/");
    return { success: true, productId: created.id };
  } catch (err: any) {
    return { success: false, error: "Gagal membuat produk: " + (err?.message || "Terjadi kesalahan") };
  }
}

export async function updateProduct(id: string, input: ProductFormValues) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const parsed = productSchema.safeParse({ ...input, id });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { variants, images, ...productData } = parsed.data;

  try {
    const existingSlug = await prisma.product.findFirst({
      where: {
        slug: productData.slug,
        id: { not: id },
      },
    });

    if (existingSlug) {
      return { success: false, error: "Slug produk sudah digunakan oleh produk lain." };
    }

    // Gunakan transaction untuk update product, images, dan variants secara aman
    await prisma.$transaction(async (tx) => {
      // Update product info
      await tx.product.update({
        where: { id },
        data: {
          name: productData.name,
          slug: productData.slug,
          category_id: productData.category_id,
          short_description: productData.short_description,
          description: productData.description,
          top_note: productData.top_note,
          middle_note: productData.middle_note,
          base_note: productData.base_note,
          specifications: productData.specifications,
          usage_suggestion: productData.usage_suggestion,
          is_featured: productData.is_featured,
          is_active: productData.is_active,
        },
      });

      // Update images: delete existing and re-create to maintain order and status
      await tx.productImage.deleteMany({
        where: { product_id: id },
      });

      if (images && images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((img, idx) => ({
            product_id: id,
            url: img.url,
            storage_path: img.storage_path || null,
            alt_text: img.alt_text || productData.name,
            sort_order: img.sort_order ?? idx,
            is_primary: idx === 0 || img.is_primary,
          })),
        });
      }

      // Update variants: delete existing and re-create
      await tx.productVariant.deleteMany({
        where: { product_id: id },
      });

      if (variants && variants.length > 0) {
        await tx.productVariant.createMany({
          data: variants.map((v, idx) => ({
            product_id: id,
            name: v.name,
            sku: v.sku || null,
            price: v.price,
            stock: v.stock,
            low_stock_threshold: v.low_stock_threshold ?? 0,
            is_active: v.is_active ?? true,
            sort_order: v.sort_order ?? idx,
          })),
        });
      }
    });

    safeRevalidate("/admin/products");
    safeRevalidate(`/admin/products/${id}/edit`);
    safeRevalidate(`/produk/${productData.slug}`);
    safeRevalidate("/katalog");
    safeRevalidate("/");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui produk: " + (err?.message || "Terjadi kesalahan") };
  }
}

export async function toggleProductStatus(id: string, is_active: boolean) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        variants: true,
      },
    });

    if (!product) {
      return { success: false, error: "Produk tidak ditemukan." };
    }

    // Aturan bisnis: Jika mengaktifkan produk, harus memenuhi syarat
    if (is_active) {
      if (product.images.length === 0) {
        return { success: false, error: "Produk tidak dapat diaktifkan: minimal harus memiliki 1 gambar." };
      }
      const activeVariants = product.variants.filter((v) => v.is_active);
      if (activeVariants.length === 0) {
        return { success: false, error: "Produk tidak dapat diaktifkan: minimal harus memiliki 1 varian aktif." };
      }
      const hasValidPrice = activeVariants.some((v) => v.price > 0);
      if (!hasValidPrice) {
        return { success: false, error: "Produk tidak dapat diaktifkan: varian aktif harus memiliki harga > Rp 0." };
      }
    }

    await prisma.product.update({
      where: { id },
      data: { is_active },
    });

    safeRevalidate("/admin/products");
    safeRevalidate("/katalog");
    safeRevalidate("/");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal mengubah status produk." };
  }
}
