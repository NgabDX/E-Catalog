import React from "react";
import { NegotiationsListClient } from "./NegotiationsListClient";
import { getAdminNegotiations } from "@/lib/actions/negotiation";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Pusat Negosiasi B2B - Admin Bali Bagus",
};

export default async function AdminNegotiationsPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const negotiations = await getAdminNegotiations();
  return <NegotiationsListClient initialNegotiations={negotiations as any} />;
}
