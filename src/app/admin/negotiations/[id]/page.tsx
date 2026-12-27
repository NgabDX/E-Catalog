import React from "react";
import { AdminNegotiationDetailClient } from "./AdminNegotiationDetailClient";
import { getAdminNegotiationDetail } from "@/lib/actions/negotiation";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";

export const metadata = {
  title: "Detail Negosiasi Grosir - Admin Bali Bagus",
};

export default async function AdminNegotiationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await params;
  const negotiation = await getAdminNegotiationDetail(resolvedParams.id);

  if (!negotiation) {
    notFound();
  }

  return <AdminNegotiationDetailClient negotiation={negotiation} />;
}
