import React from "react";
import { BaliLogisticsClient } from "./BaliLogisticsClient";
import { getBaliShippingZones } from "@/lib/actions/wholesale";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Pengaturan Logistik Bali - Admin Bali Bagus",
};

export default async function BaliLogisticsPage() {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const zones = await getBaliShippingZones();
  return <BaliLogisticsClient initialZones={zones} />;
}
