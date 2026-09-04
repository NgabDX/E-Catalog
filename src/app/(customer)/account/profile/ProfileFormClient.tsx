"use client";

import React, { useState, useTransition } from "react";
import { updateCustomerProfile } from "@/lib/actions/customer";
import { updateCustomerPassword } from "@/lib/actions/auth";
import { useToast } from "@/components/ui/Toast";
import { User, Phone, Mail, Lock, ShieldCheck } from "lucide-react";

interface ProfileFormClientProps {
  initialData: {
    full_name: string;
    email: string;
    whatsapp_number: string | null;
  };
}

export function ProfileFormClient({ initialData }: ProfileFormClientProps) {
  const { success, error } = useToast();
  const [isPendingProfile, startProfileTransition] = useTransition();
  const [isPendingPassword, startPasswordTransition] = useTransition();

  // Profile State
  const [fullName, setFullName] = useState(initialData.full_name);
  const [waNumber, setWaNumber] = useState(initialData.whatsapp_number || "");

  // Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    startProfileTransition(async () => {
      const res = await updateCustomerProfile({
        full_name: fullName,
        whatsapp_number: waNumber,
      });

      if (res.success) {
        success("Profil berhasil diperbarui!");
      } else {
        error(res.error || "Gagal memperbarui profil.");
      }
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmNewPassword) {
      error("Konfirmasi password baru tidak cocok.");
      return;
    }

    startPasswordTransition(async () => {
      const res = await updateCustomerPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });

      if (res.success) {
        success("Kata sandi berhasil diperbarui!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
      } else {
        error(res.error || "Gagal mengubah kata sandi.");
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* 1. Form Data Diri */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div>
          <h2 className="text-lg font-serif font-semibold text-ink">Profil Pelanggan</h2>
          <p className="text-xs text-ink-subtle">
            Perbarui nama dan nomor WhatsApp untuk mempermudah konfirmasi pesanan Anda.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-lg">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Nama Lengkap *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <User className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Email (Read-only)
            </label>
            <div className="relative">
              <input
                type="email"
                disabled
                value={initialData.email}
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border bg-canvas-cream/50 text-ink-subtle cursor-not-allowed"
              />
              <Mail className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            <p className="text-[10px] text-ink-subtle">Email terikat pada akun dan tidak dapat diubah di sini.</p>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Nomor WhatsApp *
            </label>
            <div className="relative">
              <input
                type="tel"
                required
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="081234567890"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Phone className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPendingProfile}
              className="px-6 py-2.5 rounded-pill bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition disabled:opacity-60 shadow-xs"
            >
              {isPendingProfile ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Form Ubah Kata Sandi */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-canvas-cream text-primary flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-serif font-semibold text-ink">Ubah Kata Sandi</h2>
            <p className="text-xs text-ink-subtle">
              Gunakan kata sandi baru yang kuat untuk menjaga keamanan akun Anda.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-lg">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Kata Sandi Saat Ini *
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan kata sandi lama Anda"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Lock className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Kata Sandi Baru *
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Lock className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Konfirmasi Kata Sandi Baru *
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Lock className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPendingPassword}
              className="px-6 py-2.5 rounded-pill bg-ink text-white text-xs font-semibold hover:bg-ink/80 transition disabled:opacity-60 shadow-xs"
            >
              {isPendingPassword ? "Memperbarui Sandi..." : "Perbarui Kata Sandi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
