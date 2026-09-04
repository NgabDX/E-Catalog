import { Prisma } from "@prisma/client";

export type ProfileWithAddresses = Prisma.ProfileGetPayload<{
  include: {
    addresses: {
      where: { is_active: true };
      orderBy: { is_primary: "desc" };
    };
  };
}>;

export type OrderWithRelations = Prisma.OrderGetPayload<{
  include: {
    customer: true;
    items: {
      include: {
        product: true;
        variant: true;
      };
    };
  };
}>;

export interface AddressSnapshotData {
  label: string;
  recipient_name: string;
  recipient_phone: string;
  address_line: string;
  city: string;
  province: string;
  postal_code?: string | null;
  notes?: string | null;
}

export interface ReorderItemStatus {
  product_id: string | null;
  variant_id: string | null;
  original_name: string;
  original_variant: string;
  original_price: number;
  original_quantity: number;
  current_price: number;
  current_stock: number;
  is_available: boolean; // product and variant still exist & active
  is_stock_sufficient: boolean;
  price_changed: boolean;
  status: "available" | "insufficient_stock" | "unavailable";
  alternative_products?: Array<{
    id: string;
    name: string;
    slug: string;
    minPrice: number;
    category_name: string;
  }>;
}

export interface ReorderValidationResult {
  order_id: string;
  order_number: string;
  customer_name: string;
  eligible_to_reorder: boolean;
  reason?: string;
  available_items: ReorderItemStatus[];
  insufficient_stock_items: ReorderItemStatus[];
  unavailable_items: ReorderItemStatus[];
  has_price_change: boolean;
}
