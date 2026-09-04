import React from "react";
import { notFound } from "next/navigation";
import { getReorderData } from "@/lib/actions/order";
import { getAppSetting } from "@/lib/actions/settings";
import { trackEvent } from "@/lib/actions/analytics";
import { ReorderClient } from "./ReorderClient";

interface ReorderPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata = {
  title: "Pesan Ulang Dupa - Bali Bagus",
};

export default async function CustomerReorderPage({ params }: ReorderPageProps) {
  const { id } = await params;

  const [reorderData, rawWa] = await Promise.all([
    getReorderData(id),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
  ]);

  if (!reorderData) {
    notFound();
  }

  // Non-blocking event tracking for reorder_click
  trackEvent({
    event_name: "reorder_click",
    order_id: id,
    metadata: {
      order_number: reorderData.order_number,
      eligible: reorderData.eligible_to_reorder,
    },
  }).catch(() => {});

  return (
    <div className="space-y-6">
      <ReorderClient reorderData={reorderData} whatsappNumber={rawWa} />
    </div>
  );
}
