/**
 * Type Definitions untuk Fase 4 Track B: Otomatisasi Lanjutan & CMS
 */

export interface AnalyticsEventInput {
  event_name: string;
  user_id?: string | null;
  product_id?: string | null;
  variant_id?: string | null;
  order_id?: string | null;
  metadata?: Record<string, any> | null;
}

export interface AnalyticsSummaryResult {
  totalEvents: number;
  catalogViews: number;
  productViews: number;
  chatClicks: number;
  registers: number;
  logins: number;
  reorderClicks: number;
  ordersCreated: number;
  recentEvents: Array<{
    id: string;
    event_name: string;
    user_id?: string | null;
    product_id?: string | null;
    variant_id?: string | null;
    order_id?: string | null;
    created_at: Date;
    metadata: any;
  }>;
}

export interface ReportsFilterParams {
  startDate?: string;
  start_date?: string;
  endDate?: string;
  end_date?: string;
  status?: string;
}

export interface ReportsSummaryResult {
  period: {
    startDate: string;
    endDate: string;
  };
  totalOrders: number;
  validOrdersCount: number; // Excludes cancelled
  cancelledOrdersCount: number;
  totalRevenue: number; // Excludes cancelled
  averageOrderValue: number;
  statusDistribution: Record<string, number>;
  topProducts: Array<{
    product_name: string;
    total_quantity: number;
    total_sales: number;
  }>;
  topVariants: Array<{
    product_name: string;
    variant_name: string;
    sku: string | null;
    total_quantity: number;
    total_sales: number;
  }>;
  topCustomers: Array<{
    customer_id: string;
    name: string;
    email: string;
    whatsapp: string | null;
    orders_count: number;
    total_spent: number;
  }>;
}

export interface PendingFollowUpOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string | null;
  customer_email?: string;
  created_at: Date;
  hours_pending: number;
  total: number;
  items_summary?: string;
}

export interface PendingFollowUpBreakdown {
  followupHours: number;
  allPending: PendingFollowUpOrder[];
  over24h: PendingFollowUpOrder[];
  over72h: PendingFollowUpOrder[];
  totalCount: number;
}

export interface LowStockVariantItem {
  id: string;
  product_id: string;
  product_name: string;
  product_slug?: string;
  variant_name: string;
  sku: string | null;
  price?: number;
  stock: number;
  threshold: number;
  is_active?: boolean;
}

export interface AppSettingsMap {
  store_name: string;
  whatsapp_number: string;
  pending_order_followup_hours: number;
  auto_cancel_pending_enabled: boolean;
  low_stock_default_threshold: number;
}
