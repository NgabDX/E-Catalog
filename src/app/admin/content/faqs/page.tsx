import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getAllFaqsAdmin } from "@/lib/actions/content";
import { FaqManagementClient } from "./FaqManagementClient";

export default async function AdminContentFaqsPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const faqs = await getAllFaqsAdmin();

  return (
    <div>
      <AdminHeader
        title="Pengelolaan Tanya Jawab (FAQ)"
        description="Kelola pertanyaan umum pelanggan seputar dupa abu dingin, pengiriman, dan cara pemesanan."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <FaqManagementClient initialFaqs={faqs} />
      </div>
    </div>
  );
}
