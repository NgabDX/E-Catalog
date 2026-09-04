import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma/client";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProductForm } from "@/components/admin/ProductForm";

export default async function NewProductPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const categories = await prisma.category.findMany({
    where: { is_active: true },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <AdminHeader
        title="Tambah Produk Dupa Baru"
        description="Lengkapi formulir produk, foto, dan varian harga untuk menambah katalog dupa."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
