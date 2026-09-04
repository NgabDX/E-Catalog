"use server";

import { prisma } from "@/lib/prisma/client";
import { verifyAdminSession } from "./auth";
import { revalidatePath } from "next/cache";
import {
  createPageSchema,
  CreatePageInput,
  updatePageSchema,
  UpdatePageInput,
  createFaqSchema,
  CreateFaqInput,
  updateFaqSchema,
  UpdateFaqInput,
} from "@/lib/validators/content";

// Helper aman untuk revalidatePath agar tidak throw di lingkungan non-Next.js server request (e.g. testing CLI)
function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {}
}

// ==========================================
// 1. CMS PAGES (KONTEN STATIS)
// ==========================================

/**
 * Mengambil konten halaman publik berdasarkan slug (dengan fallback)
 */
export async function getPageBySlug(slug: string) {
  try {
    return await prisma.page.findFirst({
      where: {
        slug,
        status: "published",
      },
    });
  } catch (err) {
    return null;
  }
}

/**
 * Mengambil seluruh daftar halaman untuk CMS Admin
 */
export async function getAllPagesAdmin() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return [];
  }

  return await prisma.page.findMany({
    orderBy: { updated_at: "desc" },
  });
}

/**
 * Mengambil detail halaman berdasarkan ID (Admin only)
 */
export async function getPageById(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return null;
  }

  return await prisma.page.findUnique({
    where: { id },
  });
}

/**
 * Membuat halaman CMS baru (Admin only)
 */
export async function createCmsPage(input: CreatePageInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const parsed = createPageSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input tidak valid." };
  }

  const existing = await prisma.page.findUnique({
    where: { slug: parsed.data.slug },
  });
  if (existing) {
    return { success: false, error: "Halaman dengan slug ini sudah ada." };
  }

  try {
    const page = await prisma.page.create({
      data: parsed.data,
    });

    safeRevalidate(`/${page.slug}`);
    safeRevalidate("/admin/content/pages");
    return { success: true, page };
  } catch (err: any) {
    return { success: false, error: "Gagal membuat halaman: " + (err?.message || "") };
  }
}

/**
 * Memperbarui halaman CMS (Admin only)
 */
export async function updateCmsPage(id: string, input: Partial<CreatePageInput>) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    const page = await prisma.page.update({
      where: { id },
      data: input,
    });

    safeRevalidate(`/${page.slug}`);
    safeRevalidate("/admin/content/pages");
    return { success: true, page };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui halaman: " + (err?.message || "") };
  }
}

/**
 * Menghapus halaman CMS (Admin only)
 */
export async function deleteCmsPage(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    const page = await prisma.page.delete({
      where: { id },
    });

    safeRevalidate(`/${page.slug}`);
    safeRevalidate("/admin/content/pages");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menghapus halaman." };
  }
}

// ==========================================
// 2. FAQ (PERTANYAAN UMUM)
// ==========================================

/**
 * Mengambil daftar FAQ aktif untuk halaman publik
 */
export async function getActiveFaqs() {
  try {
    return await prisma.fAQ.findMany({
      where: { is_active: true },
      orderBy: { sort_order: "asc" },
    });
  } catch (err) {
    return [];
  }
}

/**
 * Mengambil seluruh FAQ untuk CMS Admin
 */
export async function getAllFaqsAdmin() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return [];
  }

  return await prisma.fAQ.findMany({
    orderBy: [{ sort_order: "asc" }, { created_at: "desc" }],
  });
}

/**
 * Membuat FAQ baru (Admin only)
 */
export async function createFaq(input: CreateFaqInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const parsed = createFaqSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input FAQ tidak valid." };
  }

  try {
    const faq = await prisma.fAQ.create({
      data: parsed.data,
    });

    safeRevalidate("/faq");
    safeRevalidate("/admin/content/faqs");
    return { success: true, faq };
  } catch (err: any) {
    return { success: false, error: "Gagal membuat FAQ: " + (err?.message || "") };
  }
}

/**
 * Memperbarui FAQ (Admin only)
 */
export async function updateFaq(id: string, input: Partial<CreateFaqInput>) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    const faq = await prisma.fAQ.update({
      where: { id },
      data: input,
    });

    safeRevalidate("/faq");
    safeRevalidate("/admin/content/faqs");
    return { success: true, faq };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui FAQ: " + (err?.message || "") };
  }
}

/**
 * Mengubah status aktif/nonaktif FAQ (Admin only)
 */
export async function toggleFaqActive(id: string, is_active: boolean) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    await prisma.fAQ.update({
      where: { id },
      data: { is_active },
    });

    safeRevalidate("/faq");
    safeRevalidate("/admin/content/faqs");
    return { success: true };
  } catch (err) {
    return { success: false, error: "Gagal mengubah status FAQ." };
  }
}

/**
 * Menghapus FAQ (Admin only)
 */
export async function deleteFaq(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    await prisma.fAQ.delete({
      where: { id },
    });

    safeRevalidate("/faq");
    safeRevalidate("/admin/content/faqs");
    return { success: true };
  } catch (err) {
    return { success: false, error: "Gagal menghapus FAQ." };
  }
}
