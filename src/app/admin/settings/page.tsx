import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getAppSettingsMap } from "@/lib/actions/settings";
import { SettingsClient } from "./SettingsClient";

export default async function AdminSettingsPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const settingsMap = await getAppSettingsMap();

  return (
    <div>
      <AdminHeader
        title="Pengaturan Sistem & Toko"
        description="Atur identitas toko, nomor WhatsApp resmi, otomatisasi pembatalan pesanan, dan ambang batas stok."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <SettingsClient initialSettings={settingsMap} />
      </div>
    </div>
  );
}
