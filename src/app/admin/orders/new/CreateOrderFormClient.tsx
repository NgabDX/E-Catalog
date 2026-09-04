"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createOrderForCustomer } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import { Plus, Trash2, User, Package, MapPin, ArrowLeft } from "lucide-react";

interface CreateOrderFormClientProps {
  customers: any[];
  products: any[];
  defaultCustomerId?: string;
}

export function CreateOrderFormClient({
  customers,
  products,
  defaultCustomerId,
}: CreateOrderFormClientProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [customerId, setCustomerId] = useState(defaultCustomerId || (customers[0]?.id || ""));
  const selectedCustomer = customers.find((c) => c.id === customerId);

  // Address State
  const defaultAddr = selectedCustomer?.addresses?.[0];
  const [label, setLabel] = useState(defaultAddr?.label || "Alamat Utama");
  const [recipientName, setRecipientName] = useState(defaultAddr?.recipient_name || selectedCustomer?.full_name || "");
  const [recipientPhone, setRecipientPhone] = useState(defaultAddr?.recipient_phone || selectedCustomer?.whatsapp_number || "");
  const [addressLine, setAddressLine] = useState(defaultAddr?.address_line || "");
  const [city, setCity] = useState(defaultAddr?.city || "");
  const [province, setProvince] = useState(defaultAddr?.province || "");
  const [postalCode, setPostalCode] = useState(defaultAddr?.postal_code || "");

  // Update address fields saat ganti customer
  const handleCustomerChange = (newCustId: string) => {
    setCustomerId(newCustId);
    const cust = customers.find((c) => c.id === newCustId);
    const addr = cust?.addresses?.[0];
    setRecipientName(addr?.recipient_name || cust?.full_name || "");
    setRecipientPhone(addr?.recipient_phone || cust?.whatsapp_number || "");
    setAddressLine(addr?.address_line || "");
    setCity(addr?.city || "");
    setProvince(addr?.province || "");
    setPostalCode(addr?.postal_code || "");
  };

  const handleSelectCustomerAddress = (addrId: string) => {
    const addr = selectedCustomer?.addresses?.find((a: any) => a.id === addrId);
    if (addr) {
      setLabel(addr.label);
      setRecipientName(addr.recipient_name);
      setRecipientPhone(addr.recipient_phone);
      setAddressLine(addr.address_line);
      setCity(addr.city);
      setProvince(addr.province);
      setPostalCode(addr.postal_code || "");
    }
  };

  // Items State
  const firstProd = products[0];
  const firstVar = firstProd?.variants?.[0];

  const [items, setItems] = useState<
    Array<{
      product_id: string;
      variant_id: string;
      product_name_snapshot: string;
      variant_name_snapshot: string;
      sku_snapshot: string | null;
      price_snapshot: number;
      quantity: number;
    }>
  >([
    {
      product_id: firstProd?.id || "",
      variant_id: firstVar?.id || "",
      product_name_snapshot: firstProd?.name || "",
      variant_name_snapshot: firstVar?.name || "",
      sku_snapshot: firstVar?.sku || null,
      price_snapshot: firstVar?.price || 0,
      quantity: 1,
    },
  ]);

  const [shippingCost, setShippingCost] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [status, setStatus] = useState<"pending" | "paid" | "processing" | "completed" | "cancelled">("completed");
  const [adminNote, setAdminNote] = useState("Dipesan via WhatsApp");
  const [customerNote, setCustomerNote] = useState("");

  const handleProductSelect = (index: number, prodId: string) => {
    const prod = products.find((p) => p.id === prodId);
    const vr = prod?.variants?.[0];
    setItems((prev) =>
      prev.map((it, idx) =>
        idx === index
          ? {
              ...it,
              product_id: prodId,
              variant_id: vr?.id || "",
              product_name_snapshot: prod?.name || "",
              variant_name_snapshot: vr?.name || "",
              sku_snapshot: vr?.sku || null,
              price_snapshot: vr?.price || 0,
            }
          : it
      )
    );
  };

  const handleVariantSelect = (index: number, variantId: string) => {
    const currentItem = items[index];
    const prod = products.find((p) => p.id === currentItem.product_id);
    const vr = prod?.variants?.find((v: any) => v.id === variantId);

    setItems((prev) =>
      prev.map((it, idx) =>
        idx === index
          ? {
              ...it,
              variant_id: variantId,
              variant_name_snapshot: vr?.name || "",
              sku_snapshot: vr?.sku || null,
              price_snapshot: vr?.price || 0,
            }
          : it
      )
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        product_id: firstProd?.id || "",
        variant_id: firstVar?.id || "",
        product_name_snapshot: firstProd?.name || "",
        variant_name_snapshot: firstVar?.name || "",
        sku_snapshot: firstVar?.sku || null,
        price_snapshot: firstVar?.price || 0,
        quantity: 1,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      error("Pesanan minimal harus memiliki 1 item.");
      return;
    }
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const subtotal = items.reduce((sum, it) => sum + it.price_snapshot * it.quantity, 0);
  const total = Math.max(0, subtotal + shippingCost - discount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const payload = {
        customer_id: customerId,
        status,
        shipping_cost: shippingCost,
        discount,
        customer_note: customerNote || null,
        admin_note: adminNote || null,
        address: {
          label,
          recipient_name: recipientName,
          recipient_phone: recipientPhone,
          address_line: addressLine,
          city,
          province,
          postal_code: postalCode || null,
          notes: null,
        },
        items,
      };

      const res = await createOrderForCustomer(payload);
      if (res.success) {
        success(`Pesanan ${res.orderNumber} berhasil dicatat!`);
        router.push("/admin/orders");
        router.refresh();
      } else {
        error(res.error || "Gagal membuat pesanan.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl pb-16">
      {/* 1. Pilih Pelanggan */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <h3 className="font-serif font-semibold text-base text-ink flex items-center gap-2 border-b border-canvas-border pb-3">
          <User className="w-4 h-4 text-primary" />
          <span>1. Pilih Pelanggan Terdaftar</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Pilih Pelanggan *
            </label>
            <select
              value={customerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-canvas-border bg-white focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.whatsapp_number || c.email})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Snapshot Alamat Pengiriman */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-canvas-border pb-3">
          <h3 className="font-serif font-semibold text-base text-ink flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span>2. Alamat Pengiriman (Snapshot)</span>
          </h3>

          {selectedCustomer?.addresses?.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-ink-subtle">Gunakan Alamat Tersimpan:</span>
              <select
                onChange={(e) => handleSelectCustomerAddress(e.target.value)}
                className="px-2 py-1 text-xs rounded-lg border border-canvas-border bg-canvas-cream"
              >
                {selectedCustomer.addresses.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.recipient_name})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Nama Penerima *
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Telepon / WhatsApp Penerima *
            </label>
            <input
              type="tel"
              required
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Alamat Lengkap *
            </label>
            <textarea
              rows={2}
              required
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Kota / Kabupaten *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Provinsi *
            </label>
            <input
              type="text"
              required
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>
        </div>
      </div>

      {/* 3. Item Produk & Varian */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <h3 className="font-serif font-semibold text-base text-ink flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            <span>3. Item Dupa yang Dipesan</span>
          </h3>
          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas-cream hover:bg-canvas-surface text-ink text-xs font-medium border border-canvas-border transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Item Dupa</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.map((it, idx) => {
            const currentProd = products.find((p) => p.id === it.product_id);
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-canvas-border bg-canvas-cream/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-xs"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase">
                    Pilih Produk
                  </label>
                  <select
                    value={it.product_id}
                    onChange={(e) => handleProductSelect(idx, e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-canvas-border bg-white"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase">
                    Varian Ukuran
                  </label>
                  <select
                    value={it.variant_id}
                    onChange={(e) => handleVariantSelect(idx, e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-canvas-border bg-white"
                  >
                    {currentProd?.variants?.map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({formatRupiah(v.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={it.price_snapshot}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price_snapshot: parseFloat(e.target.value) || 0 } : item
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-canvas-border bg-white font-semibold text-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-ink-subtle uppercase">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, quantity: parseInt(e.target.value, 10) || 1 } : item
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-canvas-border bg-white"
                  />
                </div>

                <div className="sm:col-span-1 flex items-center justify-end pt-3 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Hapus Item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Kalkulasi & Status Pesanan */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4 text-xs">
        <h3 className="font-serif font-semibold text-base text-ink border-b border-canvas-border pb-3">
          4. Rincian Biaya & Status Pesanan
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Status Pesanan
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-white"
            >
              <option value="pending">Menunggu Konfirmasi</option>
              <option value="paid">Sudah Dibayar</option>
              <option value="processing">Sedang Diproses</option>
              <option value="completed">Selesai (Sudah Dikirim)</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Ongkos Kirim (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-white"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Diskon / Potongan (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border bg-white"
            />
          </div>

          <div className="space-y-1 sm:col-span-3">
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
              Catatan Internal Admin (Opsional)
            </label>
            <input
              type="text"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Contoh: Pembayaran transfer BCA sudah terverifikasi"
              className="w-full px-3 py-2 text-xs rounded-xl border border-canvas-border"
            />
          </div>
        </div>

        {/* Ringkasan Total */}
        <div className="p-4 rounded-2xl bg-canvas-cream border border-canvas-border space-y-2 mt-4">
          <div className="flex justify-between text-ink-muted">
            <span>Subtotal Produk</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-muted">
            <span>Ongkos Kirim</span>
            <span>{formatRupiah(shippingCost)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Potongan Diskon</span>
              <span>-{formatRupiah(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-ink pt-2 border-t border-canvas-border">
            <span>Total Akhir</span>
            <span className="text-primary text-base">{formatRupiah(total)}</span>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-between gap-4 pt-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 rounded-xl border border-canvas-border text-xs font-medium text-ink-muted hover:bg-canvas-cream transition"
        >
          Kembali
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="px-8 py-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition disabled:opacity-50 shadow-sm"
        >
          {isPending ? "Menyimpan Pesanan..." : "Simpan Pesanan Pelanggan"}
        </button>
      </div>
    </form>
  );
}
