import React from "react";
import { getCustomerAddresses } from "@/lib/actions/customer";
import { AddressesClient } from "./AddressesClient";

export const metadata = {
  title: "Buku Alamat - Bali Bagus",
};

export default async function CustomerAddressesPage() {
  const addresses = await getCustomerAddresses();

  return (
    <div className="space-y-6">
      <AddressesClient initialAddresses={addresses} />
    </div>
  );
}
