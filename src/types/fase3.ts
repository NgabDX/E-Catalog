import { OrderStatus, StockMovementType, Prisma } from "@prisma/client";

export type { OrderStatus, StockMovementType };

export interface OrderStatusHistoryItem {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  note?: string | null;
  created_by?: string | null;
  created_at: Date;
}

export interface StockMovementItem {
  id: string;
  product_id?: string | null;
  variant_id: string;
  order_id?: string | null;
  type: StockMovementType;
  quantity: number;
  reason: string;
  created_by?: string | null;
  created_at: Date;
}

export interface AdminOrderFilterParams {
  q?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: "newest" | "oldest" | "total_high" | "total_low";
  page?: number | string;
  limit?: number | string;
}

export interface PaginatedAdminOrdersResult {
  orders: Array<
    Prisma.OrderGetPayload<{
      include: {
        customer: true;
        items: true;
      };
    }>
  >;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ManualPaymentInput {
  order_id: string;
  payment_method: string;
  payment_reference?: string | null;
  payment_note?: string | null;
}

export interface CancelOrderInput {
  order_id: string;
  cancellation_reason: string;
  note?: string | null;
}

export interface UpdateOrderStatusInput {
  order_id: string;
  to_status: OrderStatus;
  note?: string | null;
  courier?: string | null;
  tracking_number?: string | null;
}

export interface PendingOrderItemInput {
  product_id: string;
  variant_id: string;
  product_name_snapshot: string;
  variant_name_snapshot: string;
  sku_snapshot?: string | null;
  price_snapshot: number;
  quantity: number;
}

export interface UpdatePendingOrderInput {
  order_id: string;
  shipping_cost?: number;
  discount?: number;
  customer_note?: string | null;
  admin_note?: string | null;
  address: {
    label: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    city: string;
    province: string;
    postal_code?: string | null;
    notes?: string | null;
  };
  items: PendingOrderItemInput[];
}
