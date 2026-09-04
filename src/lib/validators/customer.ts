import { z } from "zod";

export const customerRegisterSchema = z
  .object({
    full_name: z.string().min(2, "Nama lengkap minimal 2 karakter"),
    email: z.string().email("Format email tidak valid"),
    whatsapp_number: z
      .string()
      .min(9, "Nomor WhatsApp minimal 9 digit")
      .regex(/^[0-9+ -]+$/, "Nomor WhatsApp hanya boleh angka dan tanda hubung"),
    password: z.string().min(6, "Password minimal 6 karakter"),
    confirm_password: z.string().min(6, "Konfirmasi password minimal 6 karakter"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirm_password"],
  });

export const customerPasswordChangeSchema = z
  .object({
    current_password: z.string().min(6, "Password saat ini minimal 6 karakter"),
    new_password: z.string().min(6, "Password baru minimal 6 karakter"),
    confirm_new_password: z.string().min(6, "Konfirmasi password baru minimal 6 karakter"),
  })
  .refine((data) => data.new_password === data.confirm_new_password, {
    message: "Konfirmasi password baru tidak cocok",
    path: ["confirm_new_password"],
  });

export const customerLoginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const customerProfileSchema = z.object({
  full_name: z.string().min(2, "Nama lengkap minimal 2 karakter"),
  whatsapp_number: z
    .string()
    .min(9, "Nomor WhatsApp minimal 9 digit")
    .regex(/^[0-9+ -]+$/, "Nomor WhatsApp hanya boleh angka dan tanda hubung"),
});

export const addressSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1, "Label alamat wajib diisi (cth: Rumah, Kantor)"),
  recipient_name: z.string().min(2, "Nama penerima minimal 2 karakter"),
  recipient_phone: z
    .string()
    .min(9, "Nomor telepon penerima minimal 9 digit")
    .regex(/^[0-9+ -]+$/, "Nomor telepon hanya boleh angka dan tanda hubung"),
  address_line: z.string().min(5, "Alamat lengkap minimal 5 karakter"),
  city: z.string().min(2, "Kota / Kabupaten wajib diisi"),
  province: z.string().min(2, "Provinsi wajib diisi"),
  postal_code: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  is_primary: z.boolean().default(false),
});

export const adminCreateOrderSchema = z.object({
  customer_id: z.string().min(1, "Customer wajib dipilih"),
  status: z.enum(["pending", "paid", "processing", "shipped", "completed", "cancelled"]).default("pending"),
  shipping_cost: z.coerce.number().min(0, "Ongkos kirim minimal Rp 0").default(0),
  discount: z.coerce.number().min(0, "Diskon minimal Rp 0").default(0),
  customer_note: z.string().optional().nullable(),
  admin_note: z.string().optional().nullable(),
  payment_method: z.string().optional().nullable(),
  payment_reference: z.string().optional().nullable(),
  payment_note: z.string().optional().nullable(),
  address: addressSchema.omit({ id: true, is_primary: true }),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1, "Produk wajib dipilih"),
        variant_id: z.string().min(1, "Varian wajib dipilih"),
        product_name_snapshot: z.string().min(1, "Nama produk wajib ada"),
        variant_name_snapshot: z.string().min(1, "Nama varian wajib ada"),
        sku_snapshot: z.string().optional().nullable(),
        price_snapshot: z.coerce.number().min(0, "Harga snapshot tidak boleh negatif"),
        quantity: z.coerce.number().int().min(1, "Quantity minimal 1"),
      })
    )
    .min(1, "Minimal harus ada 1 item produk dalam pesanan"),
});

export const manualPaymentSchema = z.object({
  order_id: z.string().min(1, "Order ID wajib ada"),
  payment_method: z.string().min(1, "Metode pembayaran wajib dipilih / diisi"),
  payment_reference: z.string().optional().nullable(),
  payment_note: z.string().optional().nullable(),
});

export const cancelOrderSchema = z.object({
  order_id: z.string().min(1, "Order ID wajib ada"),
  cancellation_reason: z.string().min(3, "Alasan pembatalan minimal 3 karakter"),
  note: z.string().optional().nullable(),
});

export const updateOrderStatusSchema = z.object({
  order_id: z.string().min(1, "Order ID wajib ada"),
  to_status: z.enum(["pending", "paid", "processing", "shipped", "completed", "cancelled"]),
  note: z.string().optional().nullable(),
  courier: z.string().optional().nullable(),
  tracking_number: z.string().optional().nullable(),
});

export const updatePendingOrderSchema = z.object({
  order_id: z.string().min(1, "Order ID wajib ada"),
  shipping_cost: z.coerce.number().min(0, "Ongkos kirim minimal Rp 0").default(0),
  discount: z.coerce.number().min(0, "Diskon minimal Rp 0").default(0),
  customer_note: z.string().optional().nullable(),
  admin_note: z.string().optional().nullable(),
  address: addressSchema.omit({ id: true, is_primary: true }),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1, "Produk wajib dipilih"),
        variant_id: z.string().min(1, "Varian wajib dipilih"),
        product_name_snapshot: z.string().min(1, "Nama produk wajib ada"),
        variant_name_snapshot: z.string().min(1, "Nama varian wajib ada"),
        sku_snapshot: z.string().optional().nullable(),
        price_snapshot: z.coerce.number().min(0, "Harga tidak boleh negatif"),
        quantity: z.coerce.number().int().min(1, "Kuantitas minimal 1"),
      })
    )
    .min(1, "Pesanan harus memiliki minimal 1 item produk"),
});

export const addAdminNoteSchema = z.object({
  order_id: z.string().min(1, "Order ID wajib ada"),
  admin_note: z.string().min(1, "Catatan admin tidak boleh kosong"),
});

export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;
export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;
export type CustomerPasswordChangeInput = z.infer<typeof customerPasswordChangeSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type AdminCreateOrderInput = z.infer<typeof adminCreateOrderSchema>;
export type ManualPaymentSchemaInput = z.infer<typeof manualPaymentSchema>;
export type CancelOrderSchemaInput = z.infer<typeof cancelOrderSchema>;
export type UpdateOrderStatusSchemaInput = z.infer<typeof updateOrderStatusSchema>;
export type UpdatePendingOrderSchemaInput = z.infer<typeof updatePendingOrderSchema>;
export type AddAdminNoteSchemaInput = z.infer<typeof addAdminNoteSchema>;
