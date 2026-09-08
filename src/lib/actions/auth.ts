"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { loginSchema } from "@/lib/validators/auth";
import {
  customerRegisterSchema,
  customerLoginSchema,
  customerPasswordChangeSchema,
  CustomerPasswordChangeInput,
} from "@/lib/validators/customer";
import { redirect } from "next/navigation";
import { trackEvent } from "@/lib/actions/analytics";

export interface AuthActionResult {
  success: boolean;
  error?: string;
}

export interface CurrentAdminResult {
  authorized: boolean;
  user: any | null;
  profile: {
    id: string;
    user_id: string;
    name: string;
    email: string;
    role: string;
  } | null;
}

export interface CurrentCustomerResult {
  authorized: boolean;
  user: any | null;
  profile: {
    id: string;
    user_id: string;
    full_name: string;
    email: string;
    whatsapp_number: string | null;
    role: string;
  } | null;
}

/**
 * Server helper untuk memeriksa sesi admin saat ini
 */
export async function verifyAdminSession(): Promise<CurrentAdminResult> {
  if (process.env.TEST_ADMIN_BYPASS === "true") {
    return {
      authorized: true,
      user: { id: "dev-admin-id", email: "admin@balibagus.com" },
      profile: {
        id: "dev-admin-profile",
        user_id: "dev-admin-id",
        name: "Administrator Bali Bagus",
        email: "admin@balibagus.com",
        role: "admin",
      },
    };
  }

  try {
    const cookieStore = await cookies();
    if (cookieStore.get("dev_admin_session")?.value === "true") {
      return {
        authorized: true,
        user: { id: "dev-admin-id", email: "admin@balibagus.com" },
        profile: {
          id: "dev-admin-profile",
          user_id: "dev-admin-id",
          name: "Administrator Bali Bagus",
          email: "admin@balibagus.com",
          role: "admin",
        },
      };
    }
  } catch {}


  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { authorized: false, user: null, profile: null };
    }

    // Verifikasi role admin di tabel admin_profiles atau profiles
    const profile = await prisma.adminProfile.findUnique({
      where: { user_id: user.id },
    });

    if (profile && profile.role === "admin") {
      return { authorized: true, user, profile };
    }

    // Cek fallback ke tabel profiles dengan role admin
    const generalProfile = await prisma.profile.findUnique({
      where: { user_id: user.id },
    });

    if (generalProfile && generalProfile.role === "admin") {
      return {
        authorized: true,
        user,
        profile: {
          id: generalProfile.id,
          user_id: generalProfile.user_id,
          name: generalProfile.full_name,
          email: generalProfile.email,
          role: generalProfile.role,
        },
      };
    }

    return { authorized: false, user, profile: null };
  } catch {
    return { authorized: false, user: null, profile: null };
  }
}

export async function getCurrentAdmin() {
  return await verifyAdminSession();
}

/**
 * Server helper untuk memeriksa sesi customer saat ini
 */
export async function getCurrentCustomer(): Promise<CurrentCustomerResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { authorized: false, user: null, profile: null };
    }

    const profile = await prisma.profile.findUnique({
      where: { user_id: user.id },
    });

    if (!profile || profile.role !== "customer") {
      return { authorized: false, user: null, profile: null };
    }

    return { authorized: true, user, profile };
  } catch {
    return { authorized: false, user: null, profile: null };
  }
}

/**
 * Server action untuk register customer
 */
export async function registerCustomer(
  input: FormData | { full_name: string; email: string; whatsapp_number: string; password: string; confirm_password?: string }
): Promise<AuthActionResult> {
  const isFormData = input instanceof FormData;
  const full_name = isFormData ? (input.get("full_name") as string) : input.full_name;
  const email = isFormData ? (input.get("email") as string) : input.email;
  const whatsapp_number = isFormData ? (input.get("whatsapp_number") as string) : input.whatsapp_number;
  const password = isFormData ? (input.get("password") as string) : input.password;
  const confirm_password = isFormData ? (input.get("confirm_password") as string) : input.confirm_password;

  const parsed = customerRegisterSchema.safeParse({
    full_name,
    email,
    whatsapp_number,
    password,
    confirm_password,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data pendaftaran tidak valid",
    };
  }

  const supabase = await createClient();

  // Daftarkan user ke Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
        whatsapp_number: parsed.data.whatsapp_number,
      },
    },
  });

  if (authError || !authData.user) {
    return {
      success: false,
      error: authError?.message || "Gagal mendaftarkan akun. Email mungkin sudah terdaftar.",
    };
  }

  try {
    // Simpan profil customer ke database Prisma
    await prisma.profile.create({
      data: {
        user_id: authData.user.id,
        role: "customer",
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        whatsapp_number: parsed.data.whatsapp_number,
      },
    });

    trackEvent({
      event_name: "register",
      user_id: authData.user.id,
      metadata: { role: "customer" },
    }).catch(() => {});

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: "Gagal menyimpan data profil customer.",
    };
  }
}

/**
 * Server action untuk login customer
 */
export async function loginCustomer(
  input: FormData | { email: string; password: string }
): Promise<AuthActionResult> {
  const isFormData = input instanceof FormData;
  const email = isFormData ? (input.get("email") as string) : input.email;
  const password = isFormData ? (input.get("password") as string) : input.password;

  const parsed = customerLoginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input tidak valid",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: "Email atau kata sandi salah. Silakan periksa kembali.",
    };
  }

  // Pastikan akun adalah role customer
  const profile = await prisma.profile.findUnique({
    where: { user_id: data.user.id },
  });

  if (!profile || profile.role !== "customer") {
    // Jika role bukan customer (misal admin mencoba login di rute customer)
    await supabase.auth.signOut();
    return {
      success: false,
      error: "Akun ini bukan akun pelanggan. Silakan gunakan portal yang sesuai.",
    };
  }

  trackEvent({
    event_name: "login",
    user_id: data.user.id,
    metadata: { role: "customer" },
  }).catch(() => {});

  return { success: true };
}

/**
 * Server action untuk logout customer
 */
export async function logoutCustomer() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Server action untuk memperbarui kata sandi customer yang sedang login
 */
export async function updateCustomerPassword(
  input: CustomerPasswordChangeInput
): Promise<AuthActionResult> {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile || !auth.user) {
    return { success: false, error: "Akses ditolak. Silakan login kembali." };
  }

  const parsed = customerPasswordChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input kata sandi tidak valid",
    };
  }

  const supabase = await createClient();

  // Verifikasi kata sandi lama terlebih dahulu
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: auth.profile.email,
    password: parsed.data.current_password,
  });

  if (signInError) {
    return {
      success: false,
      error: "Kata sandi saat ini tidak sesuai. Periksa kembali kata sandi Anda.",
    };
  }

  // Update kata sandi baru
  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Gagal memperbarui kata sandi.",
    };
  }

  return { success: true };
}

/**
 * Server action untuk admin login
 */
export async function loginAdmin(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input tidak valid",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: "Email atau kata sandi salah. Silakan periksa kembali.",
    };
  }

  // Verifikasi role di admin_profiles atau profiles
  const profile = await prisma.adminProfile.findUnique({
    where: { user_id: data.user.id },
  });

  const generalProfile = await prisma.profile.findUnique({
    where: { user_id: data.user.id },
  });

  const isAdmin = (profile && profile.role === "admin") || (generalProfile && generalProfile.role === "admin");

  if (!isAdmin) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: "Akses ditolak. Akun Anda tidak memiliki hak akses administrator.",
    };
  }

  trackEvent({
    event_name: "login",
    user_id: data.user.id,
    metadata: { role: "admin" },
  }).catch(() => {});

  return { success: true };
}

/**
 * Server action untuk admin logout
 */
export async function logoutAdmin() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("dev_admin_session");
  } catch {}
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {}
  redirect("/admin/login");
}

/**
 * Server action untuk masuk instan mode Developer / Demo Admin
 */
export async function loginDevAdmin(): Promise<AuthActionResult> {
  try {
    const cookieStore = await cookies();
    cookieStore.set("dev_admin_session", "true", {
      path: "/",
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7, // 7 hari
      sameSite: "lax",
    });
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal mengaktifkan sesi dev admin." };
  }
}

