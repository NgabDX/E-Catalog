"use server";

import { prisma } from "@/lib/prisma/client";
import { ProductFilterParams, ProductWithRelations } from "@/types";

export async function getPublicProducts(params?: ProductFilterParams) {
  try {
    const page = Number(params?.page) || 1;
    const limit = Number(params?.limit) || 12;
    const skip = (page - 1) * limit;

    const where: any = {
      is_active: true,
      category: {
        is_active: true,
      },
      images: {
        some: {},
      },
      variants: {
        some: {
          is_active: true,
          price: { gt: 0 },
        },
      },
    };

    if (params?.q && params.q.trim() !== "") {
      where.OR = [
        { name: { contains: params.q, mode: "insensitive" } },
        { short_description: { contains: params.q, mode: "insensitive" } },
        { description: { contains: params.q, mode: "insensitive" } },
        { top_note: { contains: params.q, mode: "insensitive" } },
      ];
    }

    if (params?.category && params.category !== "all") {
      where.category = {
        ...where.category,
        slug: params.category,
      };
    }

    if (params?.stock === "in_stock") {
      where.variants = {
        some: {
          is_active: true,
          price: { gt: 0 },
          stock: { gt: 0 },
        },
      };
    } else if (params?.stock === "out_of_stock") {
      where.variants = {
        none: {
          is_active: true,
          stock: { gt: 0 },
        },
      };
    }

    let orderBy: any = { created_at: "desc" };
    if (params?.sort === "name_asc") {
      orderBy = { name: "asc" };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: true,
          images: {
            orderBy: { sort_order: "asc" },
          },
          variants: {
            orderBy: { sort_order: "asc" },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    let sortedProducts = products as unknown as ProductWithRelations[];
    if (params?.sort === "price_asc") {
      sortedProducts.sort((a, b) => {
        const minA = Math.min(...a.variants.filter((v) => v.is_active && v.price > 0).map((v) => v.price));
        const minB = Math.min(...b.variants.filter((v) => v.is_active && v.price > 0).map((v) => v.price));
        return minA - minB;
      });
    } else if (params?.sort === "price_desc") {
      sortedProducts.sort((a, b) => {
        const minA = Math.min(...a.variants.filter((v) => v.is_active && v.price > 0).map((v) => v.price));
        const minB = Math.min(...b.variants.filter((v) => v.is_active && v.price > 0).map((v) => v.price));
        return minB - minA;
      });
    }

    return {
      products: sortedProducts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  } catch (err) {
    return {
      products: [] as ProductWithRelations[],
      total: 0,
      page: 1,
      totalPages: 1,
    };
  }
}

export async function getFeaturedProducts(limit = 4) {
  try {
    return (await prisma.product.findMany({
      where: {
        is_active: true,
        is_featured: true,
        category: { is_active: true },
        images: { some: {} },
        variants: {
          some: { is_active: true, price: { gt: 0 } },
        },
      },
      take: limit,
      orderBy: { created_at: "desc" },
      include: {
        category: true,
        images: { orderBy: { sort_order: "asc" } },
        variants: { orderBy: { sort_order: "asc" } },
      },
    })) as unknown as ProductWithRelations[];
  } catch (err) {
    return [] as ProductWithRelations[];
  }
}

export async function getPublicProductBySlug(slug: string, isAdmin = false) {
  try {
    const where: any = { slug };

    if (!isAdmin) {
      where.is_active = true;
      where.category = { is_active: true };
      where.images = { some: {} };
      where.variants = {
        some: { is_active: true, price: { gt: 0 } },
      };
    }

    const product = await prisma.product.findFirst({
      where,
      include: {
        category: true,
        images: { orderBy: { sort_order: "asc" } },
        variants: { orderBy: { sort_order: "asc" } },
      },
    });

    return product as unknown as ProductWithRelations | null;
  } catch (err) {
    return null;
  }
}

export async function getRelatedProducts(categoryId: string, excludeProductId: string, limit = 4) {
  try {
    return (await prisma.product.findMany({
      where: {
        category_id: categoryId,
        id: { not: excludeProductId },
        is_active: true,
        images: { some: {} },
        variants: {
          some: { is_active: true, price: { gt: 0 } },
        },
      },
      take: limit,
      orderBy: { created_at: "desc" },
      include: {
        category: true,
        images: { orderBy: { sort_order: "asc" } },
        variants: { orderBy: { sort_order: "asc" } },
      },
    })) as unknown as ProductWithRelations[];
  } catch (err) {
    return [] as ProductWithRelations[];
  }
}
