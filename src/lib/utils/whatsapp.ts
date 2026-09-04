import { formatPhoneNumber, formatRupiah } from "./formatters";
import { ReorderValidationResult } from "@/types/fase2";

export interface GenerateWhatsAppLinkParams {
  phoneNumber?: string | null;
  productName: string;
  variantName?: string | null;
  price?: number | null;
  isOutOfStock?: boolean;
}

/**
 * Utility untuk menghasilkan link WhatsApp dinamis dan kontekstual (wa.me)
 */
export function generateWhatsAppLink({
  phoneNumber,
  productName,
  variantName,
  price,
  isOutOfStock = false,
}: GenerateWhatsAppLinkParams): string {
  const rawNumber =
    phoneNumber ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    process.env.WHATSAPP_NUMBER ||
    "6281234567890";

  const targetNumber = formatPhoneNumber(rawNumber);

  if (!productName || !targetNumber) {
    return "/kontak";
  }

  let message = "";

  if (variantName && variantName.trim() !== "") {
    if (isOutOfStock) {
      message = `Halo, saya ingin bertanya stok:\nProduk: ${productName.trim()}\nUkuran: ${variantName.trim()}\nApakah stok tersedia kembali?`;
    } else {
      const priceText =
        typeof price === "number" && !isNaN(price) && price > 0
          ? formatRupiah(price)
          : "-";

      message = `Halo, saya ingin memesan:\nProduk: ${productName.trim()}\nUkuran: ${variantName.trim()}\nHarga: ${priceText}\nMohon info lebih lanjut.`;
    }
  } else {
    message = `Halo, saya ingin bertanya tentang produk:\nProduk: ${productName.trim()}\nMohon info varian dan harga.`;
  }

  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}

export const generateWhatsAppUrl = generateWhatsAppLink;

/**
 * Utility untuk menghasilkan WhatsApp Reorder Deep Link (Fase 2)
 */
export function generateReorderWhatsAppLink(
  reorderData: ReorderValidationResult,
  customPhoneNumber?: string | null
): string {
  const rawNumber =
    customPhoneNumber?.trim() ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    process.env.WHATSAPP_NUMBER ||
    "6281234567890";

  const targetNumber = formatPhoneNumber(rawNumber);

  // Jika nomor target kosong, arahkan ke fallback aman /kontak
  if (!targetNumber) {
    return "/kontak";
  }

  const customerName = reorderData.customer_name || "Pelanggan";
  const orderNumber = reorderData.order_number || "-";

  const hasUnavailable =
    (reorderData.unavailable_items && reorderData.unavailable_items.length > 0) ||
    (reorderData.insufficient_stock_items && reorderData.insufficient_stock_items.length > 0);

  let message = "";

  if (!hasUnavailable) {
    // Seluruh item tersedia
    const lines = reorderData.available_items.map(
      (it) => `- ${it.original_name} - ${it.original_variant} x${it.original_quantity}`
    );

    message = `Halo, saya ingin pesan ulang:\nNama: ${customerName}\nNomor pesanan lama: ${orderNumber}\n\nRincian:\n${lines.join(
      "\n"
    )}\n\nMohon konfirmasi ketersediaan dan total harga terbaru.`;
  } else {
    // Sebagian tidak tersedia (atau stok kurang)
    const availLines = reorderData.available_items.map(
      (it) => `- ${it.original_name} - ${it.original_variant} x${it.original_quantity}`
    );

    // Gabungkan item yang stoknya kurang dan item yang tidak tersedia
    const unavailItems = [
      ...(reorderData.insufficient_stock_items || []),
      ...(reorderData.unavailable_items || []),
    ];

    const unavailLines = unavailItems.map(
      (it) => `- ${it.original_name} - ${it.original_variant}`
    );

    message = `Halo, saya ingin pesan ulang:\nNama: ${customerName}\nNomor pesanan lama: ${orderNumber}\n\nRincian tersedia:\n${availLines.join(
      "\n"
    )}\n\nProduk berikut tidak tersedia:\n${unavailLines.join(
      "\n"
    )}\n\nMohon info produk pengganti jika ada.`;
  }

  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}
