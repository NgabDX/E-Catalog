import { PaymentProviderAdapter } from "../types";
import { MockPaymentAdapter } from "./mock";
import { MidtransPaymentAdapter } from "./midtrans";
import { XenditPaymentAdapter } from "./xendit";

const adapters: Record<string, PaymentProviderAdapter> = {
  mock: new MockPaymentAdapter(),
  midtrans: new MidtransPaymentAdapter(),
  xendit: new XenditPaymentAdapter(),
};

/**
 * Mendapatkan adapter pembayaran berdasarkan nama provider.
 * Mengembalikan null jika provider tidak dikenali.
 */
export function getPaymentAdapter(providerName: string): PaymentProviderAdapter | null {
  const key = (providerName || "").trim().toLowerCase();
  return adapters[key] || null;
}

export { MockPaymentAdapter, MidtransPaymentAdapter, XenditPaymentAdapter };
