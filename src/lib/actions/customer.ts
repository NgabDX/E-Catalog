"use server";

import { prisma } from "@/lib/prisma/client";
import { getCurrentCustomer } from "./auth";
import {
  customerProfileSchema,
  addressSchema,
  CustomerProfileInput,
  AddressInput,
} from "@/lib/validators/customer";
import { revalidatePath } from "next/cache";

/**
 * Mendapatkan profil customer login beserta alamat utama
 */
export async function getCustomerProfile() {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  return await prisma.profile.findUnique({
    where: { id: auth.profile.id },
    include: {
      addresses: {
        where: { is_active: true },
        orderBy: { is_primary: "desc" },
      },
      orders: {
        take: 3,
        orderBy: { created_at: "desc" },
        include: {
          items: true,
        },
      },
    },
  });
}

/**
 * Update profil dasar customer (nama lengkap & nomor WA)
 */
export async function updateCustomerProfile(input: CustomerProfileInput) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    return { success: false, error: "Akses ditolak. Silakan login terlebih dahulu." };
  }

  const parsed = customerProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input tidak valid" };
  }

  try {
    await prisma.profile.update({
      where: { id: auth.profile.id },
      data: {
        full_name: parsed.data.full_name,
        whatsapp_number: parsed.data.whatsapp_number,
      },
    });

    revalidatePath("/account");
    revalidatePath("/account/profile");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui profil." };
  }
}

/**
 * Mendapatkan daftar alamat aktif milik customer yang sedang login
 */
export async function getCustomerAddresses() {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  return await prisma.address.findMany({
    where: {
      customer_id: auth.profile.id,
      is_active: true,
    },
    orderBy: [{ is_primary: "desc" }, { created_at: "desc" }],
  });
}

/**
 * Mendapatkan detail satu alamat milik customer yang sedang login
 */
export async function getCustomerAddressById(id: string) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    throw new Error("Unauthorized");
  }

  return await prisma.address.findFirst({
    where: {
      id,
      customer_id: auth.profile.id,
      is_active: true,
    },
  });
}

/**
 * Menambahkan alamat baru untuk customer yang sedang login
 */
export async function createCustomerAddress(input: AddressInput) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    return { success: false, error: "Akses ditolak. Silakan login." };
  }

  const customerId = auth.profile.id;

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input tidak valid" };
  }

  try {
    const existingCount = await prisma.address.count({
      where: { customer_id: customerId, is_active: true },
    });

    // Jika ini adalah alamat pertama atau user menandai is_primary: true
    const shouldBePrimary = existingCount === 0 || Boolean(parsed.data.is_primary);

    await prisma.$transaction(async (tx) => {
      if (shouldBePrimary) {
        // Lepas status primary dari alamat lain
        await tx.address.updateMany({
          where: { customer_id: customerId },
          data: { is_primary: false },
        });
      }

      await tx.address.create({
        data: {
          customer_id: customerId,
          label: parsed.data.label,
          recipient_name: parsed.data.recipient_name,
          recipient_phone: parsed.data.recipient_phone,
          address_line: parsed.data.address_line,
          city: parsed.data.city,
          province: parsed.data.province,
          postal_code: parsed.data.postal_code || null,
          notes: parsed.data.notes || null,
          is_primary: shouldBePrimary,
          is_active: true,
        },
      });
    });

    revalidatePath("/account/addresses");
    revalidatePath("/account");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menyimpan alamat baru." };
  }
}

/**
 * Update alamat customer dengan verifikasi kepemilikan (ownership)
 */
export async function updateCustomerAddress(id: string, input: AddressInput) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    return { success: false, error: "Akses ditolak." };
  }

  const customerId = auth.profile.id;

  const parsed = addressSchema.safeParse({ ...input, id });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Input tidak valid" };
  }

  try {
    // Verifikasi kepemilikan alamat
    const existing = await prisma.address.findFirst({
      where: { id, customer_id: customerId, is_active: true },
    });

    if (!existing) {
      return { success: false, error: "Alamat tidak ditemukan atau bukan milik Anda." };
    }

    await prisma.$transaction(async (tx) => {
      if (parsed.data.is_primary) {
        await tx.address.updateMany({
          where: { customer_id: customerId, id: { not: id } },
          data: { is_primary: false },
        });
      }

      await tx.address.update({
        where: { id },
        data: {
          label: parsed.data.label,
          recipient_name: parsed.data.recipient_name,
          recipient_phone: parsed.data.recipient_phone,
          address_line: parsed.data.address_line,
          city: parsed.data.city,
          province: parsed.data.province,
          postal_code: parsed.data.postal_code || null,
          notes: parsed.data.notes || null,
          is_primary: parsed.data.is_primary,
        },
      });
    });

    revalidatePath("/account/addresses");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal memperbarui alamat." };
  }
}

/**
 * Soft delete alamat customer
 */
export async function deleteCustomerAddress(id: string) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    return { success: false, error: "Akses ditolak." };
  }

  const customerId = auth.profile.id;

  try {
    const existing = await prisma.address.findFirst({
      where: { id, customer_id: customerId, is_active: true },
    });

    if (!existing) {
      return { success: false, error: "Alamat tidak ditemukan." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.address.update({
        where: { id },
        data: { is_active: false, is_primary: false },
      });

      // Jika yang dihapus adalah alamat primary, alihkan primary ke alamat aktif lain jika ada
      if (existing.is_primary) {
        const remaining = await tx.address.findFirst({
          where: { customer_id: customerId, is_active: true, id: { not: id } },
          orderBy: { created_at: "desc" },
        });
        if (remaining) {
          await tx.address.update({
            where: { id: remaining.id },
            data: { is_primary: true },
          });
        }
      }
    });

    revalidatePath("/account/addresses");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menghapus alamat." };
  }
}

/**
 * Menjadikan alamat tertentu sebagai alamat utama
 */
export async function setPrimaryAddress(id: string) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    return { success: false, error: "Akses ditolak." };
  }

  const customerId = auth.profile.id;

  try {
    const existing = await prisma.address.findFirst({
      where: { id, customer_id: customerId, is_active: true },
    });

    if (!existing) {
      return { success: false, error: "Alamat tidak ditemukan." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { customer_id: customerId },
        data: { is_primary: false },
      });

      await tx.address.update({
        where: { id },
        data: { is_primary: true },
      });
    });

    revalidatePath("/account/addresses");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal mengatur alamat utama." };
  }
}
