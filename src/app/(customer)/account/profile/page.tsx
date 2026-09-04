import React from "react";
import { getCustomerProfile } from "@/lib/actions/customer";
import { ProfileFormClient } from "./ProfileFormClient";

export const metadata = {
  title: "Profil Saya - Bali Bagus",
};

export default async function CustomerProfilePage() {
  const profile = await getCustomerProfile();
  if (!profile) return null;

  return (
    <div className="space-y-6">
      <ProfileFormClient
        initialData={{
          full_name: profile.full_name,
          email: profile.email,
          whatsapp_number: profile.whatsapp_number,
        }}
      />
    </div>
  );
}
