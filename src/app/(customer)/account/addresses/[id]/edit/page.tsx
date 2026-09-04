import React from "react";
import { notFound } from "next/navigation";
import { getCustomerAddressById } from "@/lib/actions/customer";
import { AddressFormClient } from "../../AddressFormClient";

interface EditAddressPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata = {
  title: "Edit Alamat - Bali Bagus",
};

export default async function EditAddressPage({ params }: EditAddressPageProps) {
  const { id } = await params;
  const address = await getCustomerAddressById(id);

  if (!address) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <AddressFormClient initialData={address} />
    </div>
  );
}
