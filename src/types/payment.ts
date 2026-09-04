import { Prisma, PaymentStatus, PaymentLinkStatus } from "@prisma/client";

export { PaymentStatus, PaymentLinkStatus };

export type PaymentWithRelations = Prisma.PaymentGetPayload<{
  include: {
    order: {
      include: {
        customer: true;
      };
    };
  };
}>;

export type PaymentLinkWithRelations = Prisma.PaymentLinkGetPayload<{
  include: {
    order: true;
  };
}>;

export interface CreatePaymentInput {
  order_id: string;
  provider: string;
  provider_payment_id: string;
  provider_payment_url?: string | null;
  payment_method?: string | null;
  amount: number;
  currency?: string;
  status?: PaymentStatus;
  failure_reason?: string | null;
  expired_at?: Date | null;
}

export interface CreatePaymentLinkInput {
  order_id: string;
  token?: string;
  amount: number;
  created_by?: string | null;
  expires_in_hours?: number;
}

export interface RecordWebhookEventInput {
  provider: string;
  event_id?: string | null;
  provider_payment_id?: string | null;
  raw_payload: Record<string, any>;
}
