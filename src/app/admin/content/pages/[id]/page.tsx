import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getPageById } from "@/lib/actions/content";
import { PageEditorClient } from "../PageEditorClient";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminContentPageEditorPage({ params }: PageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await params;
  const isNew = resolvedParams.id === "new";

  let pageData = null;
  if (!isNew) {
    redirect(`/admin/content/pages/${resolvedParams.id}/edit`);
  }

  return (
    <div>
      <AdminHeader
        title="Tambah Halaman Baru"
        description="Sesuaikan judul, slug tautan, dan konten halaman publik e-catalog dupa."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <PageEditorClient initialPage={null} isNew={true} />
      </div>
    </div>
  );
}
