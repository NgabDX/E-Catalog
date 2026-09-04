import React from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { verifyAdminSession } from "@/lib/actions/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const pathname = headersList.get("x-invoke-path") || "";

  // Jangan redirect jika sedang di halaman login admin
  const auth = await verifyAdminSession();

  return (
    <div className="min-h-screen flex bg-canvas-light">
      {auth.authorized ? (
        <>
          <AdminSidebar />
          <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
            {children}
          </div>
        </>
      ) : (
        <div className="flex-1 min-h-screen flex items-center justify-center p-4">
          {children}
        </div>
      )}
    </div>
  );
}
