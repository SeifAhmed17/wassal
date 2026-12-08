import type { OrderStatus, OrderView } from "@/lib/types";
import { cn } from "@/lib/utils";

const LOOK: Record<OrderStatus, [string, string]> = {
  New: ["Waiting", "bg-primary-tint text-primary"],
  WithRider: ["With rider", "bg-slate-100 text-slate-700"],
  Delivered: ["Delivered", "bg-success-tint text-success"],
  Cancelled: ["Cancelled", "bg-destructive-tint text-destructive"],
};

/** The order's status as a pill. A waiting order that a rider sent back says so. */
export function StatusBadge({ order }: { order: OrderView }) {
  const sentBack = order.status === "New" && order.notDeliveredReason !== null;
  const [label, look]: [string, string] = sentBack
    ? ["Sent back", "bg-warning-tint text-warning"]
    : LOOK[order.status];
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        look,
      )}
    >
      {label}
    </span>
  );
}
