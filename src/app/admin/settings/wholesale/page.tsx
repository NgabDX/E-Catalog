import React from "react";
import { WholesaleSettingsClient } from "./WholesaleSettingsClient";
import { getWholesaleFormulaConfig, getAllWholesaleTiersAdmin } from "@/lib/actions/wholesale";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Pengaturan Rumus & Harga Grosir - Admin Bali Bagus",
};

export default async function WholesaleSettingsPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const [config, tiers] = await Promise.all([
    getWholesaleFormulaConfig(),
    getAllWholesaleTiersAdmin(),
  ]);

  return <WholesaleSettingsClient initialConfig={config} initialTiers={tiers} />;
}
