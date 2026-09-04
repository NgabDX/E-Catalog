"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updatePendingOrder } from "@/lib/actions/order";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import { Plus, Trash2, Save, AlertCircle, Package } from "lucide-react";

interface Variant {
  id: string;
  name: string;
  sku?: string | null;
  price: number;
  stock: number;
}

interface Product {
  id: string;
  name: string;
  variants: Variant[];
}

interface OrderEditClientProps {
  order: any;
  products: Product[];
}

export function OrderEditClient({ order, products }: OrderEditClientProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  // Address Snapshot State
  const initialAddress = order.address_snapshot || {};
  const [address, setAddress] = useState({
    label: initialAddress.label || "Rumah",
    recipient_name: initialAddress.recipient_name || "",
    recipient_phone: initialAddress.recipient_phone || "",
    address_line: initialAddress.address_line || "",
    city: initialAddress.city || "",
    province: initialAddress.province || "Bali",
    postal_code: initialAddress.postal_code || "",
    notes: initialAddress.notes || "",
  });

  // Items State
  const [items, setItems] = useState<
    Array<{
      product_id: string;
      variant_id: string;
      product_name_snapshot: string;
      variant_name_snapshot: string;
      sku_snapshot?: string | null;
      price_snapshot: number;
      quantity: number;
    }>
  >(
    order.items.map((it: any) => ({
      product_id: it.product_id || "",
      variant_id: it.variant_id || "",
      product_name_snapshot: it.product_name_snapshot,
      variant_name_snapshot: it.variant_name_snapshot,
      sku_snapshot: it.sku_snapshot,
      price_snapshot: it.price_snapshot,
      quantity: it.quantity,
    }))
  );

  // Pricing & Notes State
  const [shippingCost, setShippingCost] = useState<number>(order.shipping_cost || 0);
  const [discount, setDiscount] = useState<number>(order.discount || 0);
  const [customerNote, setCustomerNote] = useState<string>(order.customer_note || "");
  const [adminNote, setAdminNote] = useState<string>(order.admin_note || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Kalkulasi Subtotal & Total
  const subtotal = items.reduce((sum, it) => sum + it.price_snapshot * it.quantity, 0);
  const total = Math.max(0, subtotal + (shippingCost || 0) - (discount || 0));

  // Handler tambah item baru
  const handleAddItem = () => {
    if (products.length === 0) return;
    const defaultProduct = products[0];
    const defaultVariant = defaultProduct.variants[0];

    setItems([
      ...items,
      {
        product_id: defaultProduct.id,
        variant_id: defaultVariant.id,
        product_name_snapshot: defaultProduct.name,
        variant_name_snapshot: defaultVariant.name,
        sku_snapshot: defaultVariant.sku,
        price_snapshot: defaultVariant.price,
        quantity: 1,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      error("Pesanan harus memiliki minimal 1 item dupa.");
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const handleProductChange = (index: number, productId: string) => {
    const selectedProd = products.find((p) => p.id === productId);
    if (!selectedProd || selectedProd.variants.length === 0) return;

    const firstVar = selectedProd.variants[0];
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      product_id: selectedProd.id,
      variant_id: firstVar.id,
      product_name_snapshot: selectedProd.name,
      variant_name_snapshot: firstVar.name,
      sku_snapshot: firstVar.sku,
      price_snapshot: firstVar.price,
    };
    setItems(updated);
  };

  const handleVariantChange = (index: number, variantId: string) => {
    const currentItem = items[index];
    const currentProd = products.find((p) => p.id === currentItem.product_id);
    if (!currentProd) return;

    const selectedVar = currentProd.variants.find((v) => v.id === variantId);
    if (!selectedVar) return;

    const updated = [...items];
    updated[index] = {
      ...updated[index],
      variant_id: selectedVar.id,
      variant_name_snapshot: selectedVar.name,
      sku_snapshot: selectedVar.sku,
      price_snapshot: selectedVar.price,
    };
    setItems(updated);
  };

  const handlePriceChange = (index: number, price: number) => {
    const updated = [...items];
    updated[index].price_snapshot = Math.max(0, price);
    setItems(updated);
  };

  const handleQuantityChange = (index: number, qty: number) => {
    const updated = [...items];
    updated[index].quantity = Math.max(1, qty);
    setItems(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Minimal harus ada 1 item produk dalam pesanan.");
      return;
    }

    if (!address.recipient_name || !address.recipient_phone || !address.address_line) {
      setErrorMsg("Nama penerima, nomor telepon, dan alamat lengkap wajib diisi.");
      return;
    }

    startTransition(async () => {
      const res = await updatePendingOrder({
        order_id: order.id,
        items,
        address,
        shipping_cost: Number(shippingCost) || 0,
        discount: Number(discount) || 0,
        customer_note: customerNote.trim() || null,
        admin_note: adminNote.trim() || null,
      });

      if (res.success) {
        success("Rincian pesanan pending berhasil diperbarui!");
        router.push(`/admin/orders/${order.id}`);
        router.refresh();
      } else {
        setErrorMsg(res.error || "Gagal menyimpan perubahan pesanan.");
        error(res.error || "Gagal menyimpan perubahan pesanan.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Customer Header Info */}
      <div className="bg-white rounded-3xl p-6 border border-canvas-border shadow-xs text-xs space-y-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Pelanggan Terkait:
        </span>
        <h2 className="text-base font-bold text-ink">
          {order.customer?.full_name}{" "}
          <span className="text-ink-subtle text-xs font-normal">
            ({order.customer?.email} &bull; {order.customer?.whatsapp_number})
          </span>
        </h2>
      </div>

      {/* Product Items Editor */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-canvas-border pb-4">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            <h3 className="font-serif font-bold text-base text-ink">Rincian Item Dupa</h3>
          </div>
          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas-cream border border-canvas-border text-ink hover:bg-canvas-cream/80 text-xs font-medium transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Item Dupa</span>
          </button>
        </div>

        <div className="space-y-4 divide-y divide-canvas-border">
          {items.map((item, idx) => {
            const currentProduct = products.find((p) => p.id === item.product_id);
            const availableVariants = currentProduct?.variants || [];

            return (
              <div key={idx} className="pt-4 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
                {/* Product Select */}
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-semibold text-ink-muted block">Produk Dupa:</label>
                  <select
                    value={item.product_id}
                    onChange={(e) => handleProductChange(idx, e.target.value)}
                    className="w-full p-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Variant Select */}
                <div className="sm:col-span-3 space-y-1">
                  <label className="text-[11px] font-semibold text-ink-muted block">Varian Kemasan:</label>
                  <select
                    value={item.variant_id}
                    onChange={(e) => handleVariantChange(idx, e.target.value)}
                    className="w-full p-2 rounded-xl border border-canvas-border bg-white text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {availableVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} (Stok: {v.stock})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unit Price (Overrideable) */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-semibold text-ink-muted block">Harga Satuan (Rp):</label>
                  <input
                    type="number"
                    min={0}
                    value={item.price_snapshot}
                    onChange={(e) => handlePriceChange(idx, Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-canvas-border text-ink focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                  />
                </div>

                {/* Quantity */}
                <div className="sm:col-span-1 space-y-1">
                  <label className="text-[11px] font-semibold text-ink-muted block">Qty:</label>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-canvas-border text-ink focus:outline-none focus:ring-1 focus:ring-primary font-mono text-center"
                  />
                </div>

                {/* Line Total */}
                <div className="sm:col-span-1 space-y-1 text-right">
                  <span className="text-[10px] text-ink-subtle block">Subtotal:</span>
                  <span className="font-semibold text-primary block text-xs">
                    {formatRupiah(item.price_snapshot * item.quantity)}
                  </span>
                </div>

                {/* Delete Button */}
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    disabled={items.length <= 1}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition disabled:opacity-30"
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

      {/* Address Snapshot Editor */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-canvas-border shadow-xs space-y-4">
        <h3 className="font-serif font-bold text-base text-ink border-b border-canvas-border pb-3">
          Alamat Pengiriman (Snapshot Transaksi)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Label Alamat (cth: Rumah, Kantor):</label>
            <input
              type="text"
              value={address.label}
              onChange={(e) => setAddress({ ...address, label: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Nama Penerima:</label>
            <input
              type="text"
              value={address.recipient_name}
              onChange={(e) => setAddress({ ...address, recipient_name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Nomor Telepon Penerima:</label>
            <input
              type="text"
              value={address.recipient_phone}
              onChange={(e) => setAddress({ ...address, recipient_phone: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Kota / Kabupaten:</label>
            <input
              type="text"
              value={address.city}
              onChange={(e) => setAddress({ ...address, city: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
              required
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="font-semibold text-ink-muted block">Alamat Lengkap:</label>
            <textarea
              value={address.address_line}
              onChange={(e) => setAddress({ ...address, address_line: e.target.value })}
              rows={2}
              className="w-full p-2.5 rounded-xl border border-canvas-border resize-none"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Provinsi:</label>
            <input
              type="text"
              value={address.province}
              onChange={(e) => setAddress({ ...address, province: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Kode Pos:</label>
            <input
              type="text"
              value={address.postal_code || ""}
              onChange={(e) => setAddress({ ...address, postal_code: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-canvas-border"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="font-semibold text-ink-muted block">Catatan Tambahan Alamat (Opsional):</label>
            <input
              type="text"
              value={address.notes || ""}
              onChange={(e) => setAddress({ ...address, notes: e.target.value })}
              placeholder="Cth: Pagar hitam dekat pura / pos kamling"
              className="w-full p-2.5 rounded-xl border border-canvas-border"
            />
          </div>
        </div>
      </div>

      {/* Pricing Calculation & Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Notes Editor */}
        <div className="bg-white rounded-3xl p-6 border border-canvas-border shadow-xs space-y-4 text-xs">
          <h3 className="font-serif font-bold text-sm text-ink border-b border-canvas-border pb-2">
            Catatan Pesanan
          </h3>
          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Catatan dari Pelanggan:</label>
            <textarea
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              rows={2}
              className="w-full p-2.5 rounded-xl border border-canvas-border resize-none"
              placeholder="Cth: Mohon dikemas aman dengan bubble wrap"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-ink-muted block">Catatan Internal Admin:</label>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={2}
              className="w-full p-2.5 rounded-xl border border-canvas-border bg-amber-50/50 resize-none"
              placeholder="Catatan privat admin..."
            />
          </div>
        </div>

        {/* Pricing Summary */}
        <div className="bg-white rounded-3xl p-6 border border-canvas-border shadow-xs space-y-4 text-xs">
          <h3 className="font-serif font-bold text-sm text-ink border-b border-canvas-border pb-2">
            Rincian Biaya &amp; Total
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Subtotal Produk:</span>
              <span className="font-semibold text-ink">{formatRupiah(subtotal)}</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="text-ink-muted">Ongkos Kirim (Rp):</label>
              <input
                type="number"
                min={0}
                value={shippingCost}
                onChange={(e) => setShippingCost(Number(e.target.value))}
                className="w-32 p-1.5 rounded-xl border border-canvas-border text-right font-mono"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="text-ink-muted">Potongan Diskon (Rp):</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-32 p-1.5 rounded-xl border border-canvas-border text-right font-mono"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-canvas-border text-sm font-bold">
              <span>Total Akhir:</span>
              <span className="text-primary text-base">{formatRupiah(total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Submit */}
      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          disabled={isPending}
          onClick={() => router.back()}
          className="px-5 py-2.5 rounded-xl border border-canvas-border bg-white text-ink text-xs font-semibold hover:bg-canvas-cream transition"
        >
          Batal
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-pressed transition shadow-xs disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isPending ? "Menyimpan Perubahan..." : "Simpan Perubahan Pesanan"}</span>
        </button>
      </div>
    </form>
  );
}
