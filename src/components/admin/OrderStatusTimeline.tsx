import React from "react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { formatDate } from "@/lib/utils";
import { Clock, ArrowRight, User } from "lucide-react";

interface StatusHistoryItem {
  id: string;
  from_status: string | null;
  to_status: string;
  note?: string | null;
  created_by?: string | null;
  created_at: Date | string;
}

interface OrderStatusTimelineProps {
  histories: StatusHistoryItem[];
}

export function OrderStatusTimeline({ histories }: OrderStatusTimelineProps) {
  if (!histories || histories.length === 0) {
    return (
      <div className="p-4 rounded-2xl bg-canvas-cream/40 border border-canvas-border text-xs text-ink-muted italic">
        Belum ada catatan riwayat perubahan status.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative pl-6 border-l-2 border-canvas-border space-y-6">
        {histories.map((h, idx) => (
          <div key={h.id || idx} className="relative group">
            {/* Timeline Dot */}
            <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-primary ring-2 ring-primary/20" />

            <div className="space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {h.from_status ? (
                  <div className="flex items-center gap-1.5">
                    <OrderStatusBadge status={h.from_status} />
                    <ArrowRight className="w-3 h-3 text-ink-subtle" />
                    <OrderStatusBadge status={h.to_status} />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-ink-subtle font-medium">Status Awal:</span>
                    <OrderStatusBadge status={h.to_status} />
                  </div>
                )}

                <span className="text-[11px] text-ink-subtle flex items-center gap-1 ml-auto">
                  <Clock className="w-3 h-3" />
                  <span>
                    {formatDate(h.created_at)},{" "}
                    {new Date(h.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </span>
                </span>
              </div>

              {h.note && (
                <p className="text-ink font-medium bg-canvas-cream/40 p-2.5 rounded-xl border border-canvas-border">
                  {h.note}
                </p>
              )}

              {h.created_by && (
                <div className="text-[10px] text-ink-subtle flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>Dicatat oleh: <strong className="text-ink">{h.created_by}</strong></span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
