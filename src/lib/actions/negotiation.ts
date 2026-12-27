"use server";

import { prisma } from "@/lib/prisma/client";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { verifyAdminSession } from "./auth";
import {
  CreateNegotiationInput,
  CounterOfferInput,
  RespondNegotiationStatusInput,
} from "@/types/wholesale";
import { calculateWholesaleOrder, getWholesaleFormulaConfig } from "./wholesale";
import { generateOrderNumber } from "./order";

// Global fallback in-memory store for offline/test environments
const globalStore = globalThis as unknown as {
  __mockNegotiations?: Map<string, any>;
};
if (!globalStore.__mockNegotiations) {
  globalStore.__mockNegotiations = new Map<string, any>();
  // Seed sample negotiation for instant demo exploration
  const demoTicket = {
    id: "nego-demo-gianyar-1",
    ticket_number: "NEGO-2026-0088",
    access_token: "demo-sukawati-2026",
    shop_name: "Toko Manik Galih Sukawati",
    pic_name: "I Wayan Sudirta",
    whatsapp_number: "081234567890",
    regency: "Gianyar",
    address: "Jl. Raya Pasar Seni Sukawati No. 88, Gianyar, Bali",
    total_weight_kg: 50,
    requested_price_per_kg: 55000,
    original_system_price_per_kg: 62000,
    offered_price_per_kg: 58000,
    shipping_option: "cargo_bali",
    status: "counter_offered",
    notes: "Mohon harga spesial langganan untuk pesanan rutin 50 kg per 2 minggu.",
    created_at: new Date(Date.now() - 3600000 * 4),
    updated_at: new Date(),
    items: [
      {
        id: "item-demo-1",
        product_id: "prod-cendana",
        product_name: "Dupa Cendana Bali Kiloan",
        aroma_name: "Cendana Super",
        stick_length: "28cm",
        stick_color: "Coklat",
        quantity_kg: 30,
        target_price_per_kg: 55000,
      },
      {
        id: "item-demo-2",
        product_id: "prod-melati",
        product_name: "Dupa Melati Keraton Kiloan",
        aroma_name: "Melati Keraton",
        stick_length: "32cm",
        stick_color: "Hitam",
        quantity_kg: 20,
        target_price_per_kg: 55000,
      },
    ],
    messages: [
      {
        id: "msg-demo-1",
        sender_type: "buyer",
        sender_name: "I Wayan Sudirta (Toko Manik Galih)",
        proposed_price_per_kg: 55000,
        message: "Halo pabrik Bali Bagus, kami dari Toko Manik Galih Sukawati mengajukan penawaran harga Rp 55.000/kg untuk total volume 50 kg.",
        created_at: new Date(Date.now() - 3600000 * 4),
      },
      {
        id: "msg-demo-2",
        sender_type: "supplier",
        sender_name: "Manajer Penjualan Pabrik Bali Bagus",
        proposed_price_per_kg: 58000,
        message: "Halo Pak Wayan, terima kasih atas penawarannya. Kami berikan harga terbaik pabrik Rp 58.000/kg + gratis ongkir langsung ke Sukawati Gianyar + bonus 1kg tester dupa.",
        created_at: new Date(Date.now() - 3600000 * 2),
      },
    ],
  };
  globalStore.__mockNegotiations.set("demo-sukawati-2026", demoTicket);
  globalStore.__mockNegotiations.set("nego-demo-gianyar-1", demoTicket);
}
const mockNegotiations = globalStore.__mockNegotiations;



/**
 * Generator nomor tiket negosiasi unik: NEGO-YYYY-0001
 */
export async function generateNegotiationTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `NEGO-${currentYear}-`;

  try {
    const count = await prisma.wholesaleNegotiation.count({
      where: {
        ticket_number: { startsWith: prefix },
      },
    });

    const nextSeq = (count + 1).toString().padStart(4, "0");
    const candidate = `${prefix}${nextSeq}`;

    const existing = await prisma.wholesaleNegotiation.findUnique({
      where: { ticket_number: candidate },
    });

    if (!existing) return candidate;
    return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
  } catch {
    return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
  }
}

/**
 * Toko mengajukan negosiasi harga baru
 */
export async function createWholesaleNegotiation(input: CreateNegotiationInput) {
  try {
    if (!input.shop_name || !input.pic_name || !input.whatsapp_number) {
      return { success: false, error: "Mohon lengkapi identitas toko dan nomor WhatsApp." };
    }

    if (!input.items || input.items.length === 0) {
      return { success: false, error: "Mohon pilih minimal satu varian aroma dupa." };
    }

    const totalWeight = input.items.reduce((sum, it) => sum + (Number(it.quantity_kg) || 0), 0);
    if (totalWeight <= 0) {
      return { success: false, error: "Total kuantitas kiloan tidak boleh 0." };
    }

    // Hitung rata-rata tertimbang harga tawaran per item
    const totalTargetValue = input.items.reduce(
      (sum, it) => sum + ((Number(it.target_price_per_kg) || Number(input.requested_price_per_kg) || 0) * (Number(it.quantity_kg) || 0)),
      0
    );
    const avgRequestedPrice = totalWeight > 0 ? Math.round(totalTargetValue / totalWeight) : Number(input.requested_price_per_kg || 0);

    // Hitung estimasi harga sistem asli
    const calculation = await calculateWholesaleOrder(
      input.items.map((it) => ({
        product_id: it.product_id,
        name: it.product_name,
        aroma: it.aroma_name,
        stick_length: it.stick_length,
        stick_color: it.stick_color,
        quantity_kg: it.quantity_kg,
      })),
      { regency: input.regency }
    );

    const originalSystemPrice = calculation.active_tier?.price_per_kg || 85000;
    const ticketNumber = await generateNegotiationTicketNumber();
    const accessToken = crypto.randomBytes(24).toString("hex");

    let negotiation: any = null;
    try {
      negotiation = await prisma.wholesaleNegotiation.create({
        data: {
          ticket_number: ticketNumber,
          access_token: accessToken,
          shop_name: input.shop_name,
          pic_name: input.pic_name,
          whatsapp_number: input.whatsapp_number,
          regency: input.regency || "Denpasar",
          address: input.address || "-",
          total_weight_kg: totalWeight,
          requested_price_per_kg: avgRequestedPrice,
          original_system_price_per_kg: originalSystemPrice,
          shipping_option: input.shipping_option || "cargo_bali",
          notes: input.notes || null,
          status: "pending",
          items: {
            create: input.items.map((it) => ({
              product_id: it.product_id || null,
              product_name: it.product_name,
              aroma_name: it.aroma_name,
              stick_length: it.stick_length,
              stick_color: it.stick_color,
              quantity_kg: Number(it.quantity_kg),
              target_price_per_kg: Number(it.target_price_per_kg || avgRequestedPrice),
            })),
          },
          messages: {
            create: {
              sender_type: "buyer",
              sender_name: `${input.pic_name} (${input.shop_name})`,
              proposed_price_per_kg: avgRequestedPrice,
              message: input.notes || `Halo pabrik, kami dari ${input.shop_name} mengajukan penawaran harga grosir untuk ${input.items.length} varian aroma (Total ${totalWeight} kg). Rata-rata target harga Rp ${avgRequestedPrice.toLocaleString("id-ID")}/kg.`,
            },
          },
        },
        include: {
          items: true,
          messages: true,
        },
      });
    } catch {
      // Offline fallback
      negotiation = {
        id: `mock-nego-${Date.now()}`,
        ticket_number: ticketNumber,
        access_token: accessToken,
        shop_name: input.shop_name,
        pic_name: input.pic_name,
        whatsapp_number: input.whatsapp_number,
        regency: input.regency || "Denpasar",
        address: input.address || "-",
        total_weight_kg: totalWeight,
        requested_price_per_kg: avgRequestedPrice,
        original_system_price_per_kg: originalSystemPrice,
        shipping_option: input.shipping_option || "cargo_bali",
        notes: input.notes || null,
        status: "pending",
        created_at: new Date(),
        updated_at: new Date(),
        items: input.items.map((it, idx) => ({
          id: `mock-item-${idx}-${Date.now()}`,
          product_id: it.product_id || null,
          product_name: it.product_name,
          aroma_name: it.aroma_name,
          stick_length: it.stick_length,
          stick_color: it.stick_color,
          quantity_kg: Number(it.quantity_kg),
          target_price_per_kg: Number(it.target_price_per_kg || avgRequestedPrice),
          offered_price_per_kg: null,
        })),
        messages: [
          {
            id: `mock-msg-1-${Date.now()}`,
            sender_type: "buyer",
            sender_name: `${input.pic_name} (${input.shop_name})`,
            proposed_price_per_kg: avgRequestedPrice,
            message: input.notes || `Halo pabrik, kami dari ${input.shop_name} mengajukan penawaran harga grosir untuk ${input.items.length} varian aroma (Total ${totalWeight} kg). Rata-rata target harga Rp ${avgRequestedPrice.toLocaleString("id-ID")}/kg.`,
            created_at: new Date(),
          },
        ],
      };
      mockNegotiations.set(accessToken, negotiation);
      mockNegotiations.set(negotiation.id, negotiation);
    }

    try {
      revalidatePath("/admin/negotiations");
    } catch {}

    return {
      success: true,
      ticket_number: negotiation.ticket_number,
      token: negotiation.access_token,
      negotiation_id: negotiation.id,
      data: negotiation,
    };
  } catch (err: any) {
    console.error("[Negotiation Error]", err);
    return { success: false, error: "Gagal mengajukan negosiasi: " + (err?.message || "") };
  }
}

/**
 * Mengambil data tiket negosiasi berdasarkan Token Publik
 */
export async function getNegotiationByToken(token: string) {
  try {
    const nego = await prisma.wholesaleNegotiation.findUnique({
      where: { access_token: token },
      include: {
        items: true,
        messages: {
          orderBy: { created_at: "asc" },
        },
      },
    });

    if (nego) return nego;
    return mockNegotiations.get(token) || null;
  } catch {
    return mockNegotiations.get(token) || null;
  }
}


/**
 * Mengambil daftar negosiasi untuk Dashboard Admin
 */
export async function getAdminNegotiations(params?: { status?: string; q?: string }) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return [];
  }

  try {
    const where: any = {};
    if (params?.status && params.status !== "all") {
      where.status = params.status;
    }
    if (params?.q && params.q.trim() !== "") {
      const q = params.q.trim();
      where.OR = [
        { ticket_number: { contains: q, mode: "insensitive" } },
        { shop_name: { contains: q, mode: "insensitive" } },
        { pic_name: { contains: q, mode: "insensitive" } },
        { whatsapp_number: { contains: q, mode: "insensitive" } },
      ];
    }

    const list = await prisma.wholesaleNegotiation.findMany({
      where,
      orderBy: { created_at: "desc" },
      include: {
        items: true,
        messages: {
          orderBy: { created_at: "desc" },
          take: 1,
        },
      },
    });

    if (list.length > 0) return list;
  } catch {}

  // Fallback in-memory
  let mockList = Array.from(mockNegotiations.values());
  // Deduplicate by id
  const uniqueMap = new Map<string, any>();
  for (const it of mockList) {
    if (it.id) uniqueMap.set(it.id, it);
  }
  mockList = Array.from(uniqueMap.values());

  if (params?.status && params.status !== "all") {
    mockList = mockList.filter((it) => it.status === params.status);
  }
  if (params?.q && params.q.trim() !== "") {
    const q = params.q.trim().toLowerCase();
    mockList = mockList.filter(
      (it) =>
        it.ticket_number?.toLowerCase().includes(q) ||
        it.shop_name?.toLowerCase().includes(q) ||
        it.pic_name?.toLowerCase().includes(q)
    );
  }
  return mockList;
}

/**
 * Mengambil detail negosiasi lengkap untuk Admin beserta simulasi margin HPP itemized (per varian)
 */
export async function getAdminNegotiationDetail(id: string) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return null;
  }

  try {
    const [nego, config] = await Promise.all([
      prisma.wholesaleNegotiation.findUnique({
        where: { id },
        include: {
          items: true,
          messages: {
            orderBy: { created_at: "asc" },
          },
        },
      }),
      getWholesaleFormulaConfig(),
    ]);

    const activeNego = nego || mockNegotiations.get(id) || null;
    if (!activeNego) return null;

    const hppPerKg = config.factory_cost_hpp_per_kg || 38000;

    // Rincian perhitungan HPP & Laba per masing-masing varian aroma
    const enrichedItems = (activeNego.items || []).map((it: any) => {
      const qty = Number(it.quantity_kg) || 0;
      const targetPrice = Number(it.target_price_per_kg || activeNego.requested_price_per_kg || 0);
      const offeredPrice = it.offered_price_per_kg !== null && it.offered_price_per_kg !== undefined
        ? Number(it.offered_price_per_kg)
        : null;
      const activeItemPrice = offeredPrice !== null ? offeredPrice : targetPrice;
      const itemRevenue = qty * activeItemPrice;
      const itemHpp = qty * hppPerKg;
      const itemProfit = itemRevenue - itemHpp;
      const itemMarginPct = itemRevenue > 0 ? (itemProfit / itemRevenue) * 100 : 0;

      return {
        ...it,
        target_price_per_kg: targetPrice,
        offered_price_per_kg: offeredPrice,
        active_price_per_kg: activeItemPrice,
        hpp_per_kg: hppPerKg,
        item_revenue: itemRevenue,
        item_hpp: itemHpp,
        item_profit: itemProfit,
        item_margin_pct: Math.round(itemMarginPct * 10) / 10,
      };
    });

    const grossRevenue = enrichedItems.reduce((sum: number, it: any) => sum + it.item_revenue, 0);
    const totalHpp = enrichedItems.reduce((sum: number, it: any) => sum + it.item_hpp, 0);
    const factoryMarginRp = grossRevenue - totalHpp;
    const factoryMarginPercent = grossRevenue > 0 ? (factoryMarginRp / grossRevenue) * 100 : 0;

    return {
      ...activeNego,
      items: enrichedItems,
      hppPerKg,
      totalHpp,
      grossRevenue,
      factoryMarginRp,
      factoryMarginPercent: Math.round(factoryMarginPercent * 10) / 10,
    };
  } catch {
    const config = await getWholesaleFormulaConfig();
    const activeNego = mockNegotiations.get(id) || null;
    if (!activeNego) return null;

    const hppPerKg = config.factory_cost_hpp_per_kg || 38000;

    const enrichedItems = (activeNego.items || []).map((it: any) => {
      const qty = Number(it.quantity_kg) || 0;
      const targetPrice = Number(it.target_price_per_kg || activeNego.requested_price_per_kg || 0);
      const offeredPrice = it.offered_price_per_kg !== null && it.offered_price_per_kg !== undefined
        ? Number(it.offered_price_per_kg)
        : null;
      const activeItemPrice = offeredPrice !== null ? offeredPrice : targetPrice;
      const itemRevenue = qty * activeItemPrice;
      const itemHpp = qty * hppPerKg;
      const itemProfit = itemRevenue - itemHpp;
      const itemMarginPct = itemRevenue > 0 ? (itemProfit / itemRevenue) * 100 : 0;

      return {
        ...it,
        target_price_per_kg: targetPrice,
        offered_price_per_kg: offeredPrice,
        active_price_per_kg: activeItemPrice,
        hpp_per_kg: hppPerKg,
        item_revenue: itemRevenue,
        item_hpp: itemHpp,
        item_profit: itemProfit,
        item_margin_pct: Math.round(itemMarginPct * 10) / 10,
      };
    });

    const grossRevenue = enrichedItems.reduce((sum: number, it: any) => sum + it.item_revenue, 0);
    const totalHpp = enrichedItems.reduce((sum: number, it: any) => sum + it.item_hpp, 0);
    const factoryMarginRp = grossRevenue - totalHpp;
    const factoryMarginPercent = grossRevenue > 0 ? (factoryMarginRp / grossRevenue) * 100 : 0;

    return {
      ...activeNego,
      items: enrichedItems,
      hppPerKg,
      totalHpp,
      grossRevenue,
      factoryMarginRp,
      factoryMarginPercent: Math.round(factoryMarginPercent * 10) / 10,
    };
  }
}


/**
 * Admin mengirim Counter Offer (Tawaran Balik) per jenis produk atau global
 */
export async function sendCounterOffer(input: CounterOfferInput) {
  const auth = await verifyAdminSession();
  if (!auth.authorized) {
    return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
  }

  const adminName = input.sender_name || auth.profile?.name || "Pabrik Bali Bagus";

  try {
    const nego = await prisma.wholesaleNegotiation.findUnique({
      where: { id: input.negotiation_id },
      include: { items: true },
    });

    if (nego) {
      let avgOfferedPrice = Number(input.proposed_price_per_kg || 0);

      await prisma.$transaction(async (tx) => {
        // 1. Update item-level offered prices if provided
        if (input.items && input.items.length > 0) {
          for (const it of input.items) {
            await tx.wholesaleNegotiationItem.update({
              where: { id: it.item_id },
              data: { offered_price_per_kg: Number(it.offered_price_per_kg) },
            });
          }

          // Calculate new weighted average
          const currentItems = await tx.wholesaleNegotiationItem.findMany({
            where: { negotiation_id: nego.id },
          });
          const totalWeight = currentItems.reduce((s, it) => s + Number(it.quantity_kg), 0);
          const totalVal = currentItems.reduce((s, it) => {
            const price = Number(it.offered_price_per_kg || it.target_price_per_kg || 0);
            return s + (price * Number(it.quantity_kg));
          }, 0);
          avgOfferedPrice = totalWeight > 0 ? Math.round(totalVal / totalWeight) : avgOfferedPrice;
        } else if (input.proposed_price_per_kg && input.proposed_price_per_kg > 0) {
          avgOfferedPrice = Number(input.proposed_price_per_kg);
          await tx.wholesaleNegotiationItem.updateMany({
            where: { negotiation_id: nego.id },
            data: { offered_price_per_kg: avgOfferedPrice },
          });
        }

        // 2. Update status negosiasi
        await tx.wholesaleNegotiation.update({
          where: { id: nego.id },
          data: {
            status: "counter_offered",
            offered_price_per_kg: avgOfferedPrice,
          },
        });

        // 3. Simpan pesan counter
        await tx.negotiationMessage.create({
          data: {
            negotiation_id: nego.id,
            sender_type: "supplier",
            sender_name: adminName,
            proposed_price_per_kg: avgOfferedPrice,
            message: input.message || `Pabrik memberikan tawaran balik harga khusus dengan rata-rata Rp ${avgOfferedPrice.toLocaleString("id-ID")}/kg untuk total volume ${nego.total_weight_kg} kg.`,
          },
        });
      });

      try {
        revalidatePath(`/admin/negotiations/${nego.id}`);
        revalidatePath(`/admin/negotiations`);
        revalidatePath(`/nego/${nego.access_token}`);
      } catch {}

      return { success: true, data: { ...nego, status: "counter_offered", offered_price_per_kg: avgOfferedPrice } };
    }
  } catch (err: any) {
    console.warn("[Prisma sendCounterOffer fallback]", err?.message);
  }

  // Fallback in-memory
  const mockNego = mockNegotiations.get(input.negotiation_id);
  if (mockNego) {
    let avgOfferedPrice = Number(input.proposed_price_per_kg || 0);

    if (input.items && input.items.length > 0) {
      for (const it of input.items) {
        const match = mockNego.items.find((x: any) => x.id === it.item_id);
        if (match) {
          match.offered_price_per_kg = Number(it.offered_price_per_kg);
        }
      }
      const totalWeight = mockNego.items.reduce((s: number, it: any) => s + Number(it.quantity_kg), 0);
      const totalVal = mockNego.items.reduce((s: number, it: any) => {
        const price = Number(it.offered_price_per_kg || it.target_price_per_kg || 0);
        return s + (price * Number(it.quantity_kg));
      }, 0);
      avgOfferedPrice = totalWeight > 0 ? Math.round(totalVal / totalWeight) : avgOfferedPrice;
    } else if (input.proposed_price_per_kg && input.proposed_price_per_kg > 0) {
      avgOfferedPrice = Number(input.proposed_price_per_kg);
      mockNego.items.forEach((it: any) => {
        it.offered_price_per_kg = avgOfferedPrice;
      });
    }

    mockNego.status = "counter_offered";
    mockNego.offered_price_per_kg = avgOfferedPrice;
    mockNego.messages.push({
      id: `mock-msg-${Date.now()}`,
      sender_type: "supplier",
      sender_name: adminName,
      proposed_price_per_kg: avgOfferedPrice,
      message: input.message || `Pabrik memberikan tawaran balik harga khusus dengan rata-rata Rp ${avgOfferedPrice.toLocaleString("id-ID")}/kg.`,
      created_at: new Date(),
    });
    return { success: true, data: { ...mockNego, offered_price_per_kg: avgOfferedPrice } };
  }

  return { success: false, error: "Tiket negosiasi tidak ditemukan." };
}

/**
 * Menyetujui Kesepakatan Negosiasi (Accept Deal) & Otomatis Membuat Pesanan Resmi dengan Harga per Varian
 */
export async function acceptNegotiation(negotiationIdOrToken: string, senderType: "buyer" | "supplier" = "buyer", senderName: string = "Pembeli") {
  let nego: any = null;
  try {
    nego = await prisma.wholesaleNegotiation.findFirst({
      where: {
        OR: [{ id: negotiationIdOrToken }, { access_token: negotiationIdOrToken }],
      },
      include: { items: true },
    });
  } catch {
    nego = mockNegotiations.get(negotiationIdOrToken) || null;
  }

  if (!nego) {
    nego = mockNegotiations.get(negotiationIdOrToken) || null;
  }

  if (!nego) {
    return { success: false, error: "Tiket negosiasi tidak ditemukan." };
  }

  // Kalkulasi final dengan harga deal per masing-masing item
  const calculation = await calculateWholesaleOrder(
    nego.items.map((it: any) => {
      const agreedPrice = Number(it.offered_price_per_kg || it.target_price_per_kg || nego.offered_price_per_kg || nego.requested_price_per_kg);
      return {
        product_id: it.product_id || undefined,
        name: it.product_name,
        aroma: it.aroma_name,
        stick_length: it.stick_length,
        stick_color: it.stick_color,
        quantity_kg: it.quantity_kg,
        base_price_per_kg: agreedPrice,
      };
    }),
    {
      regency: nego.regency,
    }
  );

  const finalAvgPrice = Math.round(calculation.gross_subtotal / (nego.total_weight_kg || 1));
  let createdOrderId: string | null = null;
  let createdOrderNumber: string | null = null;

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Update status negosiasi
      await tx.wholesaleNegotiation.update({
        where: { id: nego.id },
        data: { status: "accepted" },
      });

      // 2. Tambahkan pesan sistem kesepakatan
      await tx.negotiationMessage.create({
        data: {
          negotiation_id: nego.id,
          sender_type: "system",
          sender_name: "Sistem Kesepakatan",
          proposed_price_per_kg: finalAvgPrice,
          message: `🎉 KESEPAKATAN TERCAPAI! Penawaran harga disetujui untuk ${nego.items.length} varian aroma (Total: ${nego.total_weight_kg} kg, Tagihan: Rp ${calculation.grand_total.toLocaleString("id-ID")}). Disetujui oleh: ${senderName}.`,
        },
      });

      // 3. Buat / Cari Profile Toko
      let profileId = nego.customer_id;
      if (!profileId) {
        const dummyUserId = `b2b-guest-${Date.now()}`;
        const autoEmail = `toko.${nego.whatsapp_number.replace(/\D/g, "")}@balibagus.local`;
        
        let existingProfile = await tx.profile.findFirst({
          where: {
            OR: [
              { whatsapp_number: nego.whatsapp_number },
              { email: autoEmail },
            ],
          },
        });

        if (!existingProfile) {
          existingProfile = await tx.profile.create({
            data: {
              user_id: dummyUserId,
              full_name: `${nego.shop_name} (${nego.pic_name})`,
              email: autoEmail,
              whatsapp_number: nego.whatsapp_number,
              role: "customer",
            },
          });
        }
        profileId = existingProfile.id;
      }

      // 4. Otomatis Terbitkan Pesanan Resmi (Order) dengan itemized pricing
      createdOrderNumber = await generateOrderNumber();
      const order = await tx.order.create({
        data: {
          order_number: createdOrderNumber,
          customer_id: profileId,
          status: "pending",
          subtotal: calculation.gross_subtotal,
          shipping_cost: calculation.shipping_cost,
          discount: calculation.cash_discount_amount,
          total: calculation.grand_total,
          source: "negotiation_deal",
          customer_note: `Pesanan Grosir B2B kesepakatan tiket ${nego.ticket_number}. Rata-rata: Rp ${finalAvgPrice.toLocaleString("id-ID")}/kg.`,
          admin_note: `Kesepakatan khusus B2B dari tiket ${nego.ticket_number}. Disetujui oleh ${senderName}.`,
          address_snapshot: {
            label: "Toko / Gudang",
            recipient_name: nego.pic_name,
            recipient_phone: nego.whatsapp_number,
            address_line: nego.address,
            city: nego.regency,
            province: "Bali",
            notes: `Opsi kirim: ${nego.shipping_option}`,
          },
          items: {
            create: calculation.items.map((it) => ({
              product_id: it.product_id || null,
              product_name_snapshot: `${it.name} (${it.aroma})`,
              variant_name_snapshot: `Kiloan ${it.stick_length} - Stik ${it.stick_color}`,
              price_snapshot: it.price_per_kg,
              quantity: Math.round(it.quantity_kg),
              line_total: it.subtotal,
            })),
          },
          status_histories: {
            create: {
              to_status: "pending",
              note: `Pesanan grosir otomatis diterbitkan dari hasil kesepakatan negosiasi tiket ${nego.ticket_number}.`,
              created_by: senderName,
            },
          },
        },
      });

      createdOrderId = order.id;

      // Update referensi order_id di negosiasi
      await tx.wholesaleNegotiation.update({
        where: { id: nego.id },
        data: {
          order_id: order.id,
          status: "converted_to_order",
        },
      });
    });

    try {
      revalidatePath(`/admin/negotiations/${nego.id}`);
      revalidatePath(`/admin/negotiations`);
      revalidatePath(`/admin/orders`);
      revalidatePath(`/nego/${nego.access_token}`);
    } catch {}

    return {
      success: true,
      order_id: createdOrderId,
      order_number: createdOrderNumber,
      data: { ...nego, status: "accepted", order_id: createdOrderId },
    };
  } catch (err: any) {
    console.warn("[Prisma acceptDeal fallback]", err?.message);
    // Offline Mock order creation
    createdOrderId = `mock-order-${Date.now()}`;
    createdOrderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    nego.status = "accepted";
    nego.order_id = createdOrderId;
    nego.messages.push({
      id: `mock-msg-${Date.now()}`,
      sender_type: "system",
      sender_name: "Sistem Kesepakatan",
      proposed_price_per_kg: finalAvgPrice,
      message: `🎉 KESEPAKATAN TERCAPAI! Harga penawaran disetujui untuk ${nego.items.length} varian aroma (Total: Rp ${calculation.grand_total.toLocaleString("id-ID")}).`,
      created_at: new Date(),
    });

    return {
      success: true,
      order_id: createdOrderId,
      order_number: createdOrderNumber,
      data: nego,
    };
  }
}




/**
 * Menolak Pengajuan Negosiasi
 */
export async function rejectNegotiation(negotiationId: string, reason: string, senderName: string = "Pabrik") {
  try {
    const nego = await prisma.wholesaleNegotiation.findUnique({
      where: { id: negotiationId },
    });

    if (nego) {
      await prisma.$transaction(async (tx) => {
        await tx.wholesaleNegotiation.update({
          where: { id: nego.id },
          data: { status: "rejected" },
        });

        await tx.negotiationMessage.create({
          data: {
            negotiation_id: nego.id,
            sender_type: "supplier",
            sender_name: senderName,
            message: reason || "Mohon maaf, kami belum dapat memenuhi penawaran harga yang diajukan untuk saat ini.",
          },
        });
      });

      try {
        revalidatePath(`/admin/negotiations/${nego.id}`);
        revalidatePath(`/admin/negotiations`);
        revalidatePath(`/nego/${nego.access_token}`);
      } catch {}

      return { success: true };
    }
  } catch (err: any) {
    console.warn("[Prisma rejectNegotiation fallback]", err?.message);
  }

  // Fallback in-memory
  const mockNego = mockNegotiations.get(negotiationId);
  if (mockNego) {
    mockNego.status = "rejected";
    mockNego.messages.push({
      id: `mock-msg-${Date.now()}`,
      sender_type: "supplier",
      sender_name: senderName,
      message: reason || "Mohon maaf, kami belum dapat memenuhi penawaran harga yang diajukan untuk saat ini.",
      created_at: new Date(),
    });
    return { success: true };
  }

  return { success: false, error: "Tiket negosiasi tidak ditemukan." };
}

/**
 * Mengirim pesan balasan di ruang negosiasi
 */
export async function sendNegotiationMessage(
  token: string,
  message: string,
  senderType: "buyer" | "supplier",
  senderName: string,
  proposedPrice?: number
) {
  try {
    const nego = await prisma.wholesaleNegotiation.findUnique({
      where: { access_token: token },
    });

    if (nego) {
      if (nego.status === "converted_to_order" || nego.status === "rejected") {
        return { success: false, error: "Ruang negosiasi ini telah ditutup." };
      }

      await prisma.$transaction(async (tx) => {
        if (proposedPrice && proposedPrice > 0) {
          if (senderType === "buyer") {
            await tx.wholesaleNegotiation.update({
              where: { id: nego.id },
              data: { requested_price_per_kg: proposedPrice },
            });
          } else {
            await tx.wholesaleNegotiation.update({
              where: { id: nego.id },
              data: { offered_price_per_kg: proposedPrice },
            });
          }
        }

        await tx.negotiationMessage.create({
          data: {
            negotiation_id: nego.id,
            sender_type: senderType,
            sender_name: senderName,
            proposed_price_per_kg: proposedPrice || null,
            message,
          },
        });
      });

      try {
        revalidatePath(`/nego/${token}`);
        revalidatePath(`/admin/negotiations/${nego.id}`);
      } catch {}

      return { success: true };
    }
  } catch (err: any) {
    console.warn("[Prisma sendNegotiationMessage fallback]", err?.message);
  }

  // Fallback in-memory
  const mockNego = mockNegotiations.get(token);
  if (mockNego) {
    if (proposedPrice && proposedPrice > 0) {
      if (senderType === "buyer") {
        mockNego.requested_price_per_kg = proposedPrice;
      } else {
        mockNego.offered_price_per_kg = proposedPrice;
      }
    }
    mockNego.messages.push({
      id: `mock-msg-${Date.now()}`,
      sender_type: senderType,
      sender_name: senderName,
      proposed_price_per_kg: proposedPrice || null,
      message,
      created_at: new Date(),
    });
    return { success: true };
  }

  return { success: false, error: "Tiket negosiasi tidak ditemukan." };
}

