"use server";

import { prisma } from "@/lib/prisma/client";
import { categorySchema } from "@/lib/validators/category";
import { verifyAdminSession } from "./auth";
import { revalidatePath } from "next/cache";

export async function getCategoriesAdmin() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    throw new Error("Unauthorized");
  }

  return await prisma.category.findMany({
    orderBy: { created_at: "desc" },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });
}

export async function getActiveCategories() {
  try {
    return await prisma.category.findMany({
      where: { is_active: true },
      orderBy: { name: "asc" },
    });
  } catch (err) {
    return [];
  }
}

export async function createCategory(data: {
  name: string;
  slug: string;
  description?: string | null;
  is_active?: boolean;
}) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const parsed = categorySchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const existing = await prisma.category.findUnique({
      where: { slug: parsed.data.slug },
    });

    if (existing) {
      return { success: false, error: "Slug kategori sudah digunakan, silakan gunakan slug lain." };
    }

    await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        is_active: parsed.data.is_active ?? true,
      },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/katalog");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal membuat kategori. " + (err?.message || "") };
  }
}

export async function updateCategory(
  id: string,
  data: {
    name: string;
    slug: string;
    description?: string | null;
    is_active?: boolean;
  }
) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const parsed = categorySchema.safeParse({ ...data, id });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const existingSlug = await prisma.category.findFirst({
      where: {
        slug: parsed.data.slug,
        id: { not: id },
      },
    });

    if (existingSlug) {
      return { success: false, error: "Slug kategori sudah digunakan oleh kategori lain." };
    }

    await prisma.category.update({
      where: { id },
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        is_active: parsed.data.is_active,
      },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/katalog");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui kategori." };
  }
}

export async function toggleCategoryStatus(id: string, is_active: boolean) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    await prisma.category.update({
      where: { id },
      data: { is_active },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/katalog");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal mengubah status kategori." };
  }
}
