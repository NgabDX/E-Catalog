import React from "react";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect, notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { getPageById } from "@/lib/actions/content";
import { PageEditorClient } from "../../PageEditorClient";

interface EditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminContentPageEditRoute({ params }: EditPageProps) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    redirect("/admin/login");
  }

  const resolvedParams = await params;
  const pageData = await getPageById(resolvedParams.id);
  if (!pageData) {
    notFound();
  }

  return (
    <div>
      <AdminHeader
        title={`Edit Halaman: ${pageData.title}`}
        description="Perbarui judul, tautan slug, dan konten halaman publik tanpa deploy ulang."
        adminName={auth.profile?.name || "Admin"}
      />
      <div className="p-8 max-w-7xl">
        <PageEditorClient initialPage={pageData} isNew={false} />
      </div>
    </div>
  );
}
