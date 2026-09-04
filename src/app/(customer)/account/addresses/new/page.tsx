import React from "react";
import { AddressFormClient } from "../AddressFormClient";

export const metadata = {
  title: "Tambah Alamat Baru - Bali Bagus",
};

export default function NewAddressPage() {
  return (
    <div className="space-y-6">
      <AddressFormClient />
    </div>
  );
}
