import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";
import { getAdminOrderDetail } from "@/lib/actions/order";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminOrderDetailClient } from "./AdminOrderDetailClient";

interface AdminOrderDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolved = await params;
  const order = await getAdminOrderDetail(resolved.id);

  if (!order) {
    notFound();
  }

  return (
    <div>
      <AdminHeader
        title={`Pesanan ${order.order_number}`}
        description="Detail transaksi, snapshot data produk & alamat, serta pengelolaan status pengiriman."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-8">
        <AdminOrderDetailClient order={order} />
      </div>
    </div>
  );
}
