import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";
import { getAdminOrderDetail } from "@/lib/actions/order";
import { prisma } from "@/lib/prisma/client";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { OrderEditClient } from "./OrderEditClient";
import Link from "next/link";
import { ArrowLeft, Lock, AlertTriangle } from "lucide-react";

interface AdminOrderEditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminOrderEditPage({ params }: AdminOrderEditPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolved = await params;
  const order = await getAdminOrderDetail(resolved.id);

  if (!order) {
    notFound();
  }

  // Jika status bukan pending, tolak edit
  if (order.status !== "pending") {
    return (
      <div>
        <AdminHeader
          title={`Edit Pesanan ${order.order_number}`}
          description="Pengeditan rincian pesanan terkunci."
          adminName={auth.profile?.name || "Admin"}
        />

        <div className="p-8 max-w-4xl space-y-6">
          <Link
            href={`/admin/orders/${order.id}`}
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Detail Pesanan</span>
          </Link>

          <div className="bg-white rounded-3xl p-8 border border-canvas-border shadow-xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-serif font-bold text-lg text-ink">
              Pesanan Ini Tidak Dapat Diedit
            </h2>
            <p className="text-xs text-ink-muted max-w-md mx-auto leading-relaxed">
              Sesuai dengan kebijakan sistem Fase 3, hanya pesanan berstatus{" "}
              <strong>Menunggu Konfirmasi (pending)</strong> yang dapat diedit rincian item dan harganya.
              Pesanan ini telah berstatus <strong className="capitalize text-primary">{order.status}</strong>.
            </p>
            <div className="pt-2">
              <Link
                href={`/admin/orders/${order.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition"
              >
                <span>Buka Halaman Detail Pesanan</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fetch active products with active variants
  const products = await prisma.product.findMany({
    where: { is_active: true },
    include: {
      variants: {
        where: { is_active: true },
        orderBy: { price: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const validProducts = products.filter((p) => p.variants.length > 0);

  return (
    <div>
      <AdminHeader
        title={`Edit Pesanan Pending ${order.order_number}`}
        description="Perbarui rincian produk dupa, harga khusus, ongkos kirim, dan alamat pengiriman."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-6 sm:p-8 max-w-5xl space-y-6">
        <Link
          href={`/admin/orders/${order.id}`}
          className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Batal &amp; Kembali ke Detail Pesanan</span>
        </Link>

        <OrderEditClient order={order} products={validProducts} />
      </div>
    </div>
  );
}
