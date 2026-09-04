"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  FileText,
  Save,
  X,
  ArrowUpDown,
} from "lucide-react";
import {
  createFaq,
  updateFaq,
  toggleFaqActive,
  deleteFaq,
} from "@/lib/actions/content";
import { useToast } from "@/components/ui/Toast";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
}

interface FaqManagementClientProps {
  initialFaqs: FAQItem[];
}

export function FaqManagementClient({ initialFaqs }: FaqManagementClientProps) {
  const { success, error } = useToast();
  const [faqs, setFaqs] = useState(initialFaqs);
  const [isPending, startTransition] = useTransition();

  // Modal states for Create/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FAQItem | null>(null);

  const [formData, setFormData] = useState({
    question: "",
    answer: "",
    sort_order: 0,
    is_active: true,
  });

  const openCreateModal = () => {
    setEditingFaq(null);
    setFormData({
      question: "",
      answer: "",
      sort_order: faqs.length + 1,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: FAQItem) => {
    setEditingFaq(item);
    setFormData({
      question: item.question,
      answer: item.answer,
      sort_order: item.sort_order,
      is_active: item.is_active,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingFaq(null);
  };

  const handleToggleActive = (item: FAQItem) => {
    const nextState = !item.is_active;
    startTransition(async () => {
      const res = await toggleFaqActive(item.id, nextState);
      if (res.success) {
        success(
          `FAQ "${item.question.slice(0, 30)}..." sekarang ${
            nextState ? "Aktif" : "Nonaktif"
          }.`
        );
        setFaqs((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, is_active: nextState } : f))
        );
      } else {
        error(res.error || "Gagal mengubah status FAQ.");
      }
    });
  };

  const handleDelete = (item: FAQItem) => {
    if (!window.confirm(`Hapus pertanyaan "${item.question}"?`)) return;

    startTransition(async () => {
      const res = await deleteFaq(item.id);
      if (res.success) {
        success("FAQ berhasil dihapus.");
        setFaqs((prev) => prev.filter((f) => f.id !== item.id));
      } else {
        error(res.error || "Gagal menghapus FAQ.");
      }
    });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (editingFaq) {
        const res = await updateFaq(editingFaq.id, {
          question: formData.question,
          answer: formData.answer,
          sort_order: Number(formData.sort_order),
          is_active: formData.is_active,
        });

        if (res.success && res.faq) {
          success("FAQ berhasil diperbarui!");
          setFaqs((prev) =>
            prev.map((f) => (f.id === editingFaq.id ? (res.faq as FAQItem) : f))
          );
          closeModal();
        } else {
          error(res.error || "Gagal menyimpan FAQ.");
        }
      } else {
        const res = await createFaq({
          question: formData.question,
          answer: formData.answer,
          sort_order: Number(formData.sort_order),
          is_active: formData.is_active,
        });

        if (res.success && res.faq) {
          success("FAQ baru berhasil ditambahkan!");
          setFaqs((prev) => [...prev, res.faq as FAQItem]);
          closeModal();
        } else {
          error(res.error || "Gagal menambahkan FAQ.");
        }
      }
    });
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-canvas-border pb-3">
        <Link
          href="/admin/content/pages"
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-ink-muted hover:text-ink hover:bg-canvas-cream text-xs font-medium transition"
        >
          <FileText className="w-4 h-4" />
          <span>Halaman Statis</span>
        </Link>
        <Link
          href="/admin/content/faqs"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-xs"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Tanya Jawab (FAQ)</span>
        </Link>
      </div>

      {/* Action Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-subtle">
          Daftar pertanyaan umum yang ditampilkan di halaman publik /faq.
        </p>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah FAQ Baru</span>
        </button>
      </div>

      {/* FAQs List Table */}
      <div className="rounded-3xl bg-white border border-canvas-border shadow-xs overflow-hidden">
        {faqs.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <HelpCircle className="w-10 h-10 text-ink-subtle mx-auto" />
            <div className="text-sm font-semibold text-ink">Belum Ada FAQ di Database</div>
            <p className="text-xs text-ink-subtle max-w-md mx-auto">
              Halaman publik /faq saat ini menggunakan daftar pertanyaan standar sistem. Buat FAQ
              kustom pertama Anda sekarang.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah FAQ Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-canvas-cream/50 border-b border-canvas-border text-[11px] font-semibold text-ink-subtle uppercase">
                  <th className="px-6 py-4 w-12 text-center">Urutan</th>
                  <th className="px-6 py-4">Pertanyaan & Jawaban</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border">
                {faqs.map((item) => (
                  <tr key={item.id} className="hover:bg-canvas-cream/30 transition">
                    <td className="px-6 py-4 text-center font-bold font-mono text-ink-subtle">
                      {item.sort_order}
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="font-semibold text-ink text-sm">
                        {item.question}
                      </div>
                      <div className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                        {item.answer}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        disabled={isPending}
                        className="inline-flex items-center gap-1.5 focus:outline-none"
                      >
                        {item.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="w-3 h-3" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                            <XCircle className="w-3 h-3" /> Nonaktif
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg border border-canvas-border hover:bg-canvas-cream text-ink-muted hover:text-ink transition"
                          title="Edit FAQ"
                        >
                          <Edit className="w-3.5 h-3.5 text-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg border border-canvas-border hover:bg-red-50 text-ink-muted hover:text-red-600 transition"
                          title="Hapus FAQ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Create/Edit FAQ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-xl border border-canvas-border">
            <div className="flex items-center justify-between border-b border-canvas-border pb-3">
              <h3 className="font-serif font-bold text-base text-ink">
                {editingFaq ? "Edit Pertanyaan FAQ" : "Tambah Pertanyaan FAQ Baru"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-xl hover:bg-canvas-cream text-ink-subtle hover:text-ink transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Pertanyaan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.question}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, question: e.target.value }))
                  }
                  required
                  placeholder="Contoh: Apakah abu dupa dingin dan tidak panas di tangan?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Jawaban Lengkap <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.answer}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, answer: e.target.value }))
                  }
                  required
                  rows={5}
                  placeholder="Tuliskan jawaban yang ramah, informatif, dan jelas bagi pelanggan..."
                  className="w-full p-3.5 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ink">
                    Nomor Urut Tampil
                  </label>
                  <input
                    type="number"
                    value={formData.sort_order}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        sort_order: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-canvas-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5 flex flex-col justify-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          is_active: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded text-primary focus:ring-primary border-canvas-border"
                    />
                    <span className="text-xs font-semibold text-ink">Aktif (Tayang)</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-canvas-border">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isPending ? "Menyimpan..." : "Simpan FAQ"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
