import { Prisma } from "@prisma/client";

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: true;
    images: {
      orderBy: {
        sort_order: "asc";
      };
    };
    variants: {
      orderBy: {
        sort_order: "asc";
      };
    };
  };
}>;

export type CategoryWithCount = Prisma.CategoryGetPayload<{
  include: {
    _count: {
      select: { products: true };
    };
  };
}>;

export interface ProductFilterParams {
  q?: string;
  category?: string;
  stock?: "all" | "in_stock" | "out_of_stock";
  sort?: "newest" | "price_asc" | "price_desc" | "name_asc";
  page?: number;
  limit?: number;
}
