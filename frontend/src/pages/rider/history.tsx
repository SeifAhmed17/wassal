import { useQuery } from "@tanstack/react-query";
import {
  FiCheckCircle as CheckCircle,
  FiDollarSign as DollarSign,
  FiTruck as Truck,
  FiXCircle as XCircle,
} from "react-icons/fi";
import { EmptyState, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { Table, Td, Th } from "@/components/app/table";
import { get } from "@/lib/api";
import { fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import type { HistoryDay } from "@/lib/types";

export function HistoryPage() {
  const query = useQuery({
    queryKey: ["my-history"],
    queryFn: () => get<HistoryDay[]>("/my/history"),
  });

  return (
    <div className="w-full">
      <PageHeader title="History" />
      <Loading query={query}>
        {(days) => {
          if (days.length === 0)
            return (
              <Panel>
                <EmptyState title="Nothing delivered yet" />
              </Panel>
            );

          const records = days.flatMap((day) =>
            day.orders.map((order) => ({ date: day.date, order })),
          );
          const deliveredOrders = records.filter(({ order }) => order.status === "Delivered");
          const delivered = deliveredOrders.length;
          // The rider's own money: the fee of every order he delivered, prepaid ones included.
          const fees = deliveredOrders.reduce((sum, { order }) => sum + order.deliveryFee, 0);
          const cancelled = records.filter(({ order }) => order.status === "Cancelled").length;
          const collected = days.reduce((sum, day) => sum + day.collected, 0);

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  {
                    label: "Delivered",
                    value: delivered,
                    icon: CheckCircle,
                    iconClass: "bg-success-tint text-success",
                  },
                  {
                    label: "Cancelled",
                    value: cancelled,
                    icon: XCircle,
                    iconClass: "bg-destructive-tint text-destructive",
                  },
                  {
                    label: "Collected",
                    value: fmtEGP(collected),
                    icon: DollarSign,
                    iconClass: "bg-primary-tint text-primary",
                  },
                  {
                    label: "Delivery fees",
                    value: fmtEGP(fees),
                    icon: Truck,
                    iconClass: "bg-primary-tint text-primary",
                  },
                ].map(({ label, value, icon: Icon, iconClass }) => (
                  <Panel key={label} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">{label}</p>
                        <p className="mt-1 text-2xl font-semibold tnum">{value}</p>
                      </div>
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                    </div>
                  </Panel>
                ))}
              </div>

              <Panel className="overflow-hidden">
                <Table
                  head={
                    <>
                      <Th>Date / time</Th>
                      <Th>Customer / area</Th>
                      <Th>Order</Th>
                      <Th>Status</Th>
                      <Th right>Collected</Th>
                    </>
                  }
                >
                  {records.map(({ date, order }) => {
                    const at = order.deliveredAt ?? order.cancelledAt;
                    return (
                      <tr key={`${date}-${order.id}`}>
                        <Td className="whitespace-nowrap">
                          {fmtDay(date)}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {at ? fmtTime(at) : "—"}
                          </p>
                        </Td>
                        <Td>
                          <p className="font-medium">{order.customer.name}</p>
                          <p className="text-xs text-muted-foreground">{order.placeName}</p>
                        </Td>
                        <Td className="max-w-[18rem]">{order.description}</Td>
                        <Td>
                          <StatusBadge order={order} />
                        </Td>
                        <Td right>
                          {order.status === "Cancelled"
                            ? "—"
                            : order.prepaid
                              ? "Prepaid"
                              : fmtEGP(order.collectedAmount ?? 0)}
                        </Td>
                      </tr>
                    );
                  })}
                </Table>
              </Panel>
            </div>
          );
        }}
      </Loading>
    </div>
  );
}
