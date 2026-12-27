import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { getAdminProducts } from "@/lib/actions/product";
import { prisma } from "@/lib/prisma/client";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProductsTableClient } from "./ProductsTableClient";
import { ProductWithRelations } from "@/types";

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string;
    status?: "all" | "active" | "inactive";
    categoryId?: string;
    lowStock?: string;
    page?: string;
  }>;
}

export default async function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await searchParams;
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;
  const lowStockOnly = resolvedParams.lowStock === "true";

  const [categories, data] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }).catch(() => []),
    getAdminProducts({
      q: resolvedParams.q,
      status: resolvedParams.status,
      categoryId: resolvedParams.categoryId,
      lowStockOnly,
      page,
      limit: 15,
    }),
  ]);


  return (
    <div>
      <AdminHeader
        title="Daftar Produk Dupa"
        description="Kelola seluruh katalog dupa, harga per ukuran varian, dan status tayang."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <ProductsTableClient
          initialProducts={data.products as unknown as ProductWithRelations[]}
          categories={categories}
          total={data.total}
          page={data.page}
          totalPages={data.totalPages}
        />
      </div>
    </div>
  );
}
