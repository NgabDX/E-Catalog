export interface WholesaleTierItem {
  id?: string;
  name: string;
  min_kg: number;
  max_kg?: number | null;
  price_per_kg: number;
  sort_order: number;
  is_active: boolean;
}

export type RoundingMode = "none" | "round_1000" | "floor_1000" | "unique_code";
export type AggregationMode = "accumulate_all" | "per_item";

export interface WholesaleFormulaConfig {
  aggregation_mode: AggregationMode;
  rounding_mode: RoundingMode;
  cash_discount_enabled: boolean;
  cash_discount_percentage: number;
  bonus_enabled: boolean;
  bonus_multiplier_kg: number;
  bonus_reward_kg: number;
  min_order_total_kg: number;
  min_order_per_item_kg: number;
  benchmark_retail_price_per_kg: number;
  factory_cost_hpp_per_kg: number;
}

export interface BaliShippingZoneItem {
  id?: string;
  regency_name: string;
  zone_code: string;
  base_shipping_rate: number;
  rate_per_kg: number;
  free_shipping_min_kg: number;
  estimated_delivery_days: string;
  is_active: boolean;
}

export interface WholesaleOrderItem {
  product_id?: string;
  name: string;
  aroma: string;
  stick_length: string; // "22 cm", "28 cm", "32 cm", "39 cm"
  stick_color: string;  // "Hitam", "Merah", "Kuning", "Natural"
  quantity_kg: number;
  base_price_per_kg?: number;
}

export interface WholesaleCalculationResult {
  items: Array<WholesaleOrderItem & {
    price_per_kg: number;
    subtotal: number;
    hpp_per_kg?: number;
    item_profit?: number;
    item_margin_pct?: number;
  }>;
  total_weight_kg: number;
  active_tier: WholesaleTierItem | null;
  gross_subtotal: number;
  cash_discount_amount: number;
  bonus_kg: number;
  shipping_zone: BaliShippingZoneItem | null;
  shipping_cost: number;
  is_free_shipping: boolean;
  rounding_adjustment: number;
  grand_total: number;
  unique_transfer_code: number;
  // Retail profit simulation
  estimated_retail_revenue: number;
  estimated_shop_profit: number;
  estimated_shop_margin_percentage: number;
  // Factory profit (internal)
  factory_estimated_profit: number;
}

export interface CreateNegotiationInput {
  shop_name: string;
  pic_name: string;
  whatsapp_number: string;
  regency: string;
  address: string;
  shipping_option: string;
  requested_price_per_kg?: number; // Nilai rata-rata tertimbang
  notes?: string | null;
  items: Array<{
    product_id?: string;
    product_name: string;
    aroma_name: string;
    stick_length: string;
    stick_color: string;
    quantity_kg: number;
    target_price_per_kg: number; // Harga tawaran per aroma spesifik
  }>;
}

export interface CounterOfferItemInput {
  item_id: string;
  offered_price_per_kg: number;
}

export interface CounterOfferInput {
  negotiation_id: string;
  proposed_price_per_kg?: number;
  items?: CounterOfferItemInput[]; // Tawaran balik per jenis aroma
  message: string;
  sender_name?: string;
}

export interface RespondNegotiationStatusInput {
  negotiation_id: string;
  action: "accept" | "reject" | "counter";
  proposed_price_per_kg?: number;
  items?: CounterOfferItemInput[];
  message?: string;
  sender_type: "buyer" | "supplier";
  sender_name: string;
}

