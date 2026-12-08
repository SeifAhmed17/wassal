import { useQuery } from "@tanstack/react-query";
import { EmptyState, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { get } from "@/lib/api";
import { fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import type { HistoryDay } from "@/lib/types";

export function HistoryPage() {
  const query = useQuery({
    queryKey: ["my-history"],
    queryFn: () => get<HistoryDay[]>("/my/history"),
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="History"
        description="What you delivered, and your orders the leader cancelled, newest day first."
      />
      <Loading query={query}>
        {(days) =>
          days.length === 0 ? (
            <Panel>
              <EmptyState title="Nothing delivered yet" />
            </Panel>
          ) : (
            <div className="space-y-8">
              {days.map((day) => {
                const delivered = day.orders.filter((o) => o.status === "Delivered").length;
                const cancelled = day.orders.length - delivered;
                return (
                  <section key={day.date}>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-semibold">{fmtDay(day.date)}</h2>
                      <p className="text-sm text-muted-foreground">
                        {delivered} delivered
                        {cancelled > 0 && ` · ${cancelled} cancelled`} · collected{" "}
                        <span className="font-semibold text-foreground tnum">
                          {fmtEGP(day.collected)}
                        </span>
                      </p>
                    </div>
                    <Panel className="divide-y divide-border">
                      {day.orders.map((order) => {
                        const at = order.deliveredAt ?? order.cancelledAt;
                        return (
                          <div
                            key={order.id}
                            className="flex items-start justify-between gap-3 p-4 text-sm"
                          >
                            <div className="min-w-0">
                              <p className="font-medium">
                                {order.customer.name} · {order.placeName}
                              </p>
                              <p className="truncate text-muted-foreground">
                                {at && `${fmtTime(at)} · `}
                                {order.description}
                              </p>
                            </div>
                            {order.status === "Cancelled" ? (
                              <div className="shrink-0">
                                <StatusBadge order={order} />
                              </div>
                            ) : (
                              <p className="shrink-0 font-semibold tnum">
                                {order.prepaid ? "Prepaid" : fmtEGP(order.collectedAmount ?? 0)}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </Panel>
                  </section>
                );
              })}
            </div>
          )
        }
      </Loading>
    </div>
  );
}
