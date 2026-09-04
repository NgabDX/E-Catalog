import { OrderStatus } from "@prisma/client";

/**
 * Matriks Validasi Transisi Status Pesanan Fase 3
 * 
 * Aturan Transisi:
 * - pending -> paid / cancelled
 * - paid -> processing / cancelled
 * - processing -> shipped / completed / cancelled
 * - shipped -> completed (tidak boleh cancelled di Fase 3)
 * - completed & cancelled adalah status akhir (locked)
 */
export function isValidStatusTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;

  switch (from) {
    case "pending":
      return to === "paid" || to === "cancelled";
    case "paid":
      return to === "processing" || to === "cancelled";
    case "processing":
      return to === "shipped" || to === "completed" || to === "cancelled";
    case "shipped":
      return to === "completed";
    case "completed":
    case "cancelled":
      return false; // Status akhir (locked)
    default:
      return false;
  }
}

/**
 * Pesan error terstruktur untuk transisi status tidak valid atau terkunci
 */
export function getStatusTransitionErrorMessage(from: OrderStatus, to: OrderStatus): string {
  if (from === "completed") {
    return "Pesanan telah berstatus Selesai (completed) dan terkunci permanen. Status tidak dapat diubah kembali. Jika perlu koreksi atau pesanan tambahan, silakan proses secara manual atau buat pesanan baru.";
  }

  if (from === "cancelled") {
    return "Pesanan telah dibatalkan (cancelled) dan terkunci permanen. Status tidak dapat diaktifkan kembali. Jika pelanggan ingin memesan ulang, silakan buat pesanan baru atau gunakan fitur Pesan Ulang.";
  }

  if (from === "shipped" && to === "cancelled") {
    return "Pesanan yang telah dikirim tidak dapat dibatalkan di sistem. Silakan koordinasikan proses retur secara manual.";
  }

  if (to === "paid") {
    return "Gunakan aksi 'Verifikasi Pembayaran' untuk menandai pesanan lunas.";
  }

  if (to === "cancelled") {
    return "Gunakan aksi 'Batalkan Pesanan' untuk membatalkan pesanan dengan mencatat alasan.";
  }

  return `Transisi status tidak diizinkan: dari '${from}' ke '${to}'.`;
}

/**
 * Cek apakah pesanan masih berstatus pending dan boleh diedit rinciannya
 */
export function isOrderPendingEditable(status: OrderStatus): boolean {
  return status === "pending";
}

/**
 * Cek apakah pesanan boleh dibatalkan
 */
export function isOrderCancellable(status: OrderStatus): boolean {
  return status === "pending" || status === "paid" || status === "processing";
}
