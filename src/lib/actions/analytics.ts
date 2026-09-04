"use server";

import { prisma } from "@/lib/prisma/client";
import { analyticsEventSchema } from "@/lib/validators/content";
import { AnalyticsEventInput, AnalyticsSummaryResult } from "@/types/fase4";
import { verifyAdminSession } from "./auth";

/**
 * Merekam event analitik internal (Non-blocking & aman tanpa data sensitif)
 * Helper terpusat yang aman dipanggil dari server actions maupun components.
 */
export async function trackEvent(input: AnalyticsEventInput) {
  return trackAnalyticsEvent(input);
}

export async function trackAnalyticsEvent(input: AnalyticsEventInput) {
  try {
    const parsed = analyticsEventSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Event payload tidak valid." };
    }

    const { event_name, user_id, product_id, variant_id, order_id, metadata } = parsed.data;

    // Filter sanitasi agar metadata tidak memuat kata sandi atau data pembayaran sensitif
    let sanitizedMetadata = metadata || {};
    if (sanitizedMetadata) {
      const forbiddenKeys = [
        "password",
        "token",
        "secret",
        "card",
        "cvv",
        "credit_card",
        "pan",
        "authorization",
        "auth",
        "hash",
        "cookie",
      ];
      const cleanMeta: Record<string, any> = {};
      for (const [k, v] of Object.entries(sanitizedMetadata)) {
        if (!forbiddenKeys.some((f) => k.toLowerCase().includes(f))) {
          cleanMeta[k] = v;
        }
      }
      sanitizedMetadata = cleanMeta;
    }

    await prisma.analyticsEvent.create({
      data: {
        event_name,
        user_id: user_id || null,
        product_id: product_id || null,
        variant_id: variant_id || null,
        order_id: order_id || null,
        metadata: sanitizedMetadata as any,
      },
    });

    return { success: true };
  } catch (err) {
    // Non-blocking UX: Jangan lempar error ke client jika event tracking gagal
    console.error("[Analytics Error]", err);
    return { success: false };
  }
}

/**
 * Mengambil ringkasan metrik analitik untuk Dashboard Admin
 */
export async function getAnalyticsSummary(periodDays: number = 30): Promise<AnalyticsSummaryResult> {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return {
      totalEvents: 0,
      catalogViews: 0,
      productViews: 0,
      chatClicks: 0,
      registers: 0,
      logins: 0,
      reorderClicks: 0,
      ordersCreated: 0,
      recentEvents: [],
    };
  }

  const since = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000);

  const [
    totalEvents,
    catalogViews,
    productViews,
    chatClicks,
    registers,
    logins,
    reorderClicks,
    ordersCreated,
    recentEvents,
  ] = await Promise.all([
    prisma.analyticsEvent.count({ where: { created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "catalog_view", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "product_view", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "chat_click", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "register", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "login", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "reorder_click", created_at: { gte: since } } }),
    prisma.analyticsEvent.count({ where: { event_name: "order_created", created_at: { gte: since } } }),
    prisma.analyticsEvent.findMany({
      where: { created_at: { gte: since } },
      orderBy: { created_at: "desc" },
      take: 25,
      select: {
        id: true,
        event_name: true,
        user_id: true,
        product_id: true,
        variant_id: true,
        order_id: true,
        created_at: true,
        metadata: true,
      },
    }),
  ]);

  return {
    totalEvents,
    catalogViews,
    productViews,
    chatClicks,
    registers,
    logins,
    reorderClicks,
    ordersCreated,
    recentEvents,
  };
}
