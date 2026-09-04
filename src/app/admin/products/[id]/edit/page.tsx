import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma/client";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductWithRelations } from "@/types";

interface EditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const { id } = await params;

  const [categories, product] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sort_order: "asc" } },
        variants: { orderBy: { sort_order: "asc" } },
      },
    }),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div>
      <AdminHeader
        title={`Edit: ${product.name}`}
        description="Perbarui informasi dupa, tambah/ubah gambar, dan kelola varian harga."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8">
        <ProductForm
          categories={categories}
          initialData={product as unknown as ProductWithRelations}
        />
      </div>
    </div>
  );
}
