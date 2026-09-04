"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAdminSession } from "./auth";

export async function uploadProductImage(formData: FormData) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  const file = formData.get("file") as File;
  if (!file) {
    return { success: false, error: "File tidak ditemukan." };
  }

  // Validasi ukuran (maks 2MB)
  if (file.size > 2 * 1024 * 1024) {
    return { success: false, error: "Ukuran file maksimum adalah 2 MB." };
  }

  // Validasi format file (jpg, png, webp)
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return { success: false, error: "Tipe file hanya boleh JPG, PNG, atau WebP." };
  }

  try {
    const supabase = createAdminClient();
    const bucketName = "product-images";

    // Pastikan bucket ada
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some((b) => b.name === bucketName);
    if (!bucketExists) {
      await supabase.storage.createBucket(bucketName, {
        public: true,
      });
    }

    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;
    const filePath = `products/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return { success: false, error: "Gagal mengunggah: " + uploadError.message };
    }

    const { data: publicData } = supabase.storage.from(bucketName).getPublicUrl(filePath);

    return {
      success: true,
      url: publicData.publicUrl,
      storage_path: filePath,
    };
  } catch (err: any) {
    return { success: false, error: "Terjadi kesalahan sistem saat unggah gambar: " + err?.message };
  }
}

export async function deleteProductImageStorage(storagePath: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak." };
  }

  try {
    const supabase = createAdminClient();
    await supabase.storage.from("product-images").remove([storagePath]);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Gagal menghapus file dari storage." };
  }
}
