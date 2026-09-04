"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginCustomer } from "@/lib/actions/auth";
import { useToast } from "@/components/ui/Toast";
import { LogIn, Mail, Lock, Sparkles, ArrowRight } from "lucide-react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const { error, success } = useToast();
  const [isPending, startTransition] = useTransition();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await loginCustomer({ email, password });
      if (res.success) {
        success("Berhasil masuk! Mengalihkan ke akun Anda...");
        router.push("/account");
        router.refresh();
      } else {
        error(res.error || "Gagal masuk. Periksa kembali email dan password Anda.");
      }
    });
  };

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-10 border border-canvas-border shadow-xs">
      <div className="text-center space-y-2 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-canvas-cream text-primary flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="font-serif font-bold text-2xl text-ink">Masuk Akun Pelanggan</h1>
        <p className="text-xs text-ink-muted">
          Akses riwayat pesanan dupa harum dan pesan ulang lebih cepat.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
            Email Terdaftar *
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Password *
            </label>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl border border-canvas-border focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 mt-2"
        >
          {isPending ? (
            <span>Memverifikasi...</span>
          ) : (
            <>
              <span>Masuk Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-canvas-border text-center space-y-3">
        <p className="text-xs text-ink-muted">
          Belum punya akun pelanggan?{" "}
          <Link href="/register" className="text-primary font-semibold hover:underline">
            Daftar Akun Baru
          </Link>
        </p>
        <div>
          <Link
            href="/admin/login"
            className="text-[11px] text-ink-subtle hover:text-ink hover:underline"
          >
            Masuk sebagai Administrator &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
