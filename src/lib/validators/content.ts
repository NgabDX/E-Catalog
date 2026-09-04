import { z } from "zod";

export const analyticsEventSchema = z.object({
  event_name: z.string().min(1, "Nama event wajib ada"),
  user_id: z.string().optional().nullable(),
  product_id: z.string().optional().nullable(),
  variant_id: z.string().optional().nullable(),
  order_id: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.any()).optional().nullable(),
});

export const createPageSchema = z.object({
  slug: z
    .string()
    .min(2, "Slug minimal 2 karakter")
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-)"),
  title: z.string().min(2, "Judul halaman minimal 2 karakter"),
  content: z.string().min(5, "Konten halaman minimal 5 karakter"),
  status: z.enum(["published", "draft"]).default("published"),
});

export const updatePageSchema = createPageSchema.extend({
  id: z.string().min(1, "ID halaman wajib ada"),
});

export const createFaqSchema = z.object({
  question: z.string().min(3, "Pertanyaan minimal 3 karakter"),
  answer: z.string().min(5, "Jawaban minimal 5 karakter"),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const updateFaqSchema = createFaqSchema.extend({
  id: z.string().min(1, "ID FAQ wajib ada"),
});

export const updateSettingsSchema = z.object({
  store_name: z.string().min(2, "Nama toko minimal 2 karakter").default("Bali Bagus Dupa"),
  whatsapp_number: z
    .string()
    .min(9, "Nomor WhatsApp minimal 9 digit")
    .regex(/^[0-9+]+$/, "Format nomor WhatsApp tidak valid"),
  store_address: z.string().optional().default(""),
  pending_order_followup_hours: z.coerce.number().int().min(1, "Minimal 1 jam").default(24),
  pending_followup_hours: z.coerce.number().int().min(1).optional(),
  auto_cancel_pending_enabled: z.boolean().default(false),
  pending_autocancel_enabled: z.boolean().optional(),
  auto_cancel_pending_hours: z.coerce.number().int().min(1).default(72),
  pending_autocancel_hours: z.coerce.number().int().min(1).optional(),
  low_stock_default_threshold: z.coerce.number().int().min(0, "Minimal 0").default(5),
  default_low_stock_threshold: z.coerce.number().int().min(0).optional(),
});

export const reportsFilterSchema = z.object({
  startDate: z.string().optional(),
  start_date: z.string().optional(),
  endDate: z.string().optional(),
  end_date: z.string().optional(),
  status: z.string().optional(),
});

export type CreatePageInput = z.infer<typeof createPageSchema>;
export type UpdatePageInput = z.infer<typeof updatePageSchema>;
export type CreateFaqInput = z.infer<typeof createFaqSchema>;
export type UpdateFaqInput = z.infer<typeof updateFaqSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type ReportsFilterInput = z.infer<typeof reportsFilterSchema>;
export type AnalyticsEventSchemaInput = z.infer<typeof analyticsEventSchema>;
