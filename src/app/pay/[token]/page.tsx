import React from "react";
import { Metadata } from "next";
import { getPaymentLinkByToken } from "@/lib/actions/payment";
import { getAppSetting } from "@/lib/actions/settings";
import { PayClient } from "./PayClient";

interface PayPageProps {
  params: Promise<{
    token: string;
  }>;
}

export async function generateMetadata({ params }: PayPageProps): Promise<Metadata> {
  const { token } = await params;
  const result = await getPaymentLinkByToken(token);

  if (result.found && result.order) {
    return {
      title: `Pembayaran Pesanan #${result.order.order_number} - Bali Bagus`,
      description: `Selesaikan pembayaran pesanan dupa harum abu dingin #${result.order.order_number}.`,
    };
  }

  return {
    title: "Tautan Pembayaran - Bali Bagus Dupa",
  };
}

export default async function PayPage({ params }: PayPageProps) {
  const { token } = await params;

  const [linkResult, rawWa] = await Promise.all([
    getPaymentLinkByToken(token),
    getAppSetting("whatsapp_number", process.env.WHATSAPP_NUMBER || "6281234567890"),
  ]);

  return (
    <div className="min-h-screen bg-canvas-surface py-8 px-4 sm:px-6">
      <PayClient
        initialResult={linkResult}
        token={token}
        supportWaNumber={rawWa}
      />
    </div>
  );
}
