"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { loginAdmin } from "@/lib/actions/auth";
import { Sparkles, Lock, Mail, AlertCircle } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await loginAdmin(formData);
      if (res.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setErrorMsg(res.error || "Gagal login. Periksa email & password.");
      }
    });
  };

  return (
    <div className="w-full max-w-md p-8 bg-white rounded-3xl border border-canvas-border shadow-md space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center mx-auto shadow-sm">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-serif text-ink font-semibold">Portal Masuk Admin</h1>
        <p className="text-xs text-ink-muted">
          Kelola katalog dupa harum abu dingin Bali Bagus
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Email Administrator
          </label>
          <div className="relative">
            <input
              type="email"
              name="email"
              required
              placeholder="admin@balibagus.com"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-canvas-border text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
            />
            <Mail className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Kata Sandi
          </label>
          <div className="relative">
            <input
              type="password"
              name="password"
              required
              placeholder="••••••••"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-canvas-border text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
            />
            <Lock className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary-pressed transition disabled:opacity-60 shadow-xs"
        >
          {isPending ? "Memverifikasi Akun..." : "Masuk ke Dashboard"}
        </button>

        <div className="pt-2">
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-canvas-border"></div>
            <span className="flex-shrink mx-3 text-ink-subtle text-[11px] uppercase font-bold tracking-wider">Akses Cepat Pengujian</span>
            <div className="flex-grow border-t border-canvas-border"></div>
          </div>

          <button
            type="button"
            onClick={async () => {
              const { loginDevAdmin } = await import("@/lib/actions/auth");
              startTransition(async () => {
                const res = await loginDevAdmin();
                if (res.success) {
                  router.push("/admin");
                  router.refresh();
                }
              });
            }}
            disabled={isPending}
            className="w-full py-2.5 px-4 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary font-medium text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Masuk Instan (Mode Demo / Admin B2B)</span>
          </button>
        </div>
      </form>
    </div>
  );
}

