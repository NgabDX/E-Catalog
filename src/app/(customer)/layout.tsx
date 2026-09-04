import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AccountNav } from "./account/AccountNav";
import { getCurrentCustomer } from "@/lib/actions/auth";
import { redirect } from "next/navigation";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getCurrentCustomer();
  if (!auth.authorized || !auth.profile) {
    redirect("/login");
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <AccountNav />
          <div className="flex-1 min-w-0 w-full">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
