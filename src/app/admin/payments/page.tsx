import React from "react";
import { redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/actions/auth";
import { getAdminPaymentsList } from "@/lib/actions/payment";
import { AdminPaymentsClient } from "./AdminPaymentsClient";

interface AdminPaymentsPageProps {
  searchParams: Promise<{
    page?: string;
    status?: string;
    search?: string;
  }>;
}

export const metadata = {
  title: "Riwayat Pembayaran Admin | Bali Bagus E-Catalog",
  description: "Kelola dan tinjau seluruh riwayat transaksi pembayaran online, payment link, dan gateway.",
};

export default async function AdminPaymentsPage({ searchParams }: AdminPaymentsPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await searchParams;
  const page = Math.max(1, Number(resolvedParams.page) || 1);
  const status = resolvedParams.status || "all";
  const search = resolvedParams.search || "";

  const paymentsData = await getAdminPaymentsList({
    page,
    limit: 15,
    status,
    search,
  });

  return (
    <AdminPaymentsClient
      initialData={paymentsData}
      currentStatus={status}
      currentSearch={search}
      currentPage={page}
    />
  );
}
