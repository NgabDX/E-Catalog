import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { getAdminCustomers } from "@/lib/actions/order";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { CustomersClient } from "./CustomersClient";

interface AdminCustomersPageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

export default async function AdminCustomersPage({ searchParams }: AdminCustomersPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolved = await searchParams;
  const customers = await getAdminCustomers(resolved.q);

  return (
    <div>
      <AdminHeader
        title="Daftar Pelanggan"
        description="Kelola akun pelanggan terdaftar dan lihat ringkasan transaksi pemesanan."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <CustomersClient initialCustomers={customers} />
      </div>
    </div>
  );
}
