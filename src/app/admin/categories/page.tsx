import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { getCategoriesAdmin } from "@/lib/actions/category";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { CategoriesClient } from "./CategoriesClient";

export default async function AdminCategoriesPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const categories = await getCategoriesAdmin();

  return (
    <div>
      <AdminHeader
        title="Kelola Kategori Aroma"
        description="Atur kategori aroma dupa untuk filter di katalog pelanggan."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-6xl">
        <CategoriesClient initialCategories={categories} />
      </div>
    </div>
  );
}
