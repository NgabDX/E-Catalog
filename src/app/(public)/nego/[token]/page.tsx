import React from "react";
import { NegotiationRoomClient } from "./NegotiationRoomClient";
import { getNegotiationByToken } from "@/lib/actions/negotiation";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Ruang Negosiasi Harga B2B - Bali Bagus",
};

export default async function NegotiationRoomPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const resolvedParams = await params;
  const negotiation = await getNegotiationByToken(resolvedParams.token);

  if (!negotiation) {
    notFound();
  }

  return <NegotiationRoomClient negotiation={negotiation} />;
}
