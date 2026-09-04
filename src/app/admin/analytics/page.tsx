import React from "react";
import { redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/actions/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getAnalyticsSummary } from "@/lib/actions/analytics";
import { AdminAnalyticsClient } from "./AdminAnalyticsClient";

interface AdminAnalyticsPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export const metadata = {
  title: "Analitik Event Internal | Bali Bagus Admin",
  description: "Pantau event tracking internal first-party: tampilan katalog, interaksi WhatsApp, dan pembuatan pesanan.",
};

export default async function AdminAnalyticsPage({
  searchParams,
}: AdminAnalyticsPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await searchParams;
  const periodDays = Math.max(1, Number(resolvedParams.period) || 30);

  const summary = await getAnalyticsSummary(periodDays);

  return (
    <div>
      <AdminHeader
        title="Analitik Event & Konversi Internal"
        description="Pelacakan aktivitas pengguna first-party secara real-time tanpa pihak ketiga untuk mengukur minat katalog dupa."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <AdminAnalyticsClient
          initialSummary={summary}
          currentPeriod={periodDays}
        />
      </div>
    </div>
  );
}
