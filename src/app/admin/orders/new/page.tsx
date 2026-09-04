import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma/client";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { CreateOrderFormClient } from "./CreateOrderFormClient";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";

interface AdminNewOrderPageProps {
  searchParams: Promise<{
    customerId?: string;
  }>;
}

export default async function AdminNewOrderPage({ searchParams }: AdminNewOrderPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolved = await searchParams;

  // Fetch customers with their non-deleted addresses
  const customers = await prisma.profile.findMany({
    where: { role: "customer" },
    include: {
      addresses: {
        where: { is_active: true },
        orderBy: [{ is_primary: "desc" }, { created_at: "desc" }],
      },
    },
    orderBy: { full_name: "asc" },
  });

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

  // Filter products to only those with variants
  const validProducts = products.filter((p) => p.variants.length > 0);

  return (
    <div>
      <AdminHeader
        title="Catat Pesanan Manual"
        description="Buat pesanan untuk pelanggan berdasarkan pesanan WhatsApp agar tersimpan di riwayat akun pelanggan."
        adminName={auth.profile?.name || "Admin"}
      />

      <div className="p-8 max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Pesanan</span>
          </Link>
        </div>

        {customers.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-canvas-border text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center">
              <UserPlus className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-lg text-ink">Belum Ada Pelanggan Terdaftar</h3>
            <p className="text-xs text-ink-muted max-w-md mx-auto">
              Pesanan harus terhubung dengan akun pelanggan agar dapat dilihat di riwayat pesanan mereka.
              Pelanggan dapat mendaftar sendiri melalui halaman Register.
            </p>
            <div className="pt-2">
              <Link
                href="/register"
                target="_blank"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-pressed transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Buka Form Pendaftaran Pelanggan</span>
              </Link>
            </div>
          </div>
        ) : validProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-canvas-border text-center space-y-4">
            <h3 className="font-serif font-bold text-lg text-ink">Belum Ada Produk Aktif</h3>
            <p className="text-xs text-ink-muted max-w-md mx-auto">
              Silakan tambahkan produk dan varian aktif terlebih dahulu di Katalog Produk.
            </p>
            <div className="pt-2">
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-pressed transition"
              >
                <span>Tambah Produk</span>
              </Link>
            </div>
          </div>
        ) : (
          <CreateOrderFormClient
            customers={customers}
            products={validProducts}
            defaultCustomerId={resolved.customerId}
          />
        )}
      </div>
    </div>
  );
}
