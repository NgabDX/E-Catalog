import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { getAdminOrders } from "@/lib/actions/order";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { OrdersListClient } from "./OrdersListClient";

interface AdminOrdersPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: "newest" | "oldest" | "total_high" | "total_low";
    page?: string;
  }>;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolved = await searchParams;
  const result = await getAdminOrders(resolved);

  return (
    <div>
      <AdminHeader
        title="Daftar Pesanan Masuk"
        description="Kelola verifikasi pembayaran manual, alur status pesanan, dan pengiriman dupa."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-6 sm:p-8 max-w-7xl">
        <OrdersListClient initialResult={result} currentFilters={resolved} />
      </div>
    </div>
  );
}
