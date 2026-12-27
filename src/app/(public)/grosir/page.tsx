import React from "react";
import { BulkOrderClient } from "./BulkOrderClient";
import {
  getWholesaleFormulaConfig,
  getWholesaleTiers,
  getBaliShippingZones,
} from "@/lib/actions/wholesale";
import { getAppSetting } from "@/lib/actions/settings";

export const metadata = {
  title: "Katalog Grosir Dupa Kiloan B2B Bali - Bali Bagus",
  description: "Pusat dupa wangi abu dingin kiloan untuk toko alat sembahyang, agen yadnya, dan distributor se-Bali. Harga berjenjang partai besar & fasilitas negosiasi.",
};

export default async function WholesalePage() {
  const [config, tiers, zones, waNumber] = await Promise.all([
    getWholesaleFormulaConfig(),
    getWholesaleTiers(),
    getBaliShippingZones(),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
  ]);

  return (
    <BulkOrderClient
      initialConfig={config}
      initialTiers={tiers}
      initialZones={zones}
      whatsappNumber={waNumber}
    />
  );
}
