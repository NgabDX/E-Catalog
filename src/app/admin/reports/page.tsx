import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getBusinessReports } from "@/lib/actions/reports";
import { ReportsClient } from "./ReportsClient";

interface ReportsPageProps {
  searchParams: Promise<{
    start_date?: string;
    end_date?: string;
  }>;
}

export default async function AdminReportsPage({ searchParams }: ReportsPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await searchParams;
  const reportData = await getBusinessReports({
    start_date: resolvedParams.start_date,
    end_date: resolvedParams.end_date,
  });

  return (
    <div>
      <AdminHeader
        title="Laporan Penjualan & Analitik Bisnis"
        description="Analisis performa pendapatan dupa, produk terlaris, dan ekspor data pesanan ke CSV."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <ReportsClient initialReport={reportData} />
      </div>
    </div>
  );
}
