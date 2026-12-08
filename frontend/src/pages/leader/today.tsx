import { useQuery } from "@tanstack/react-query";
import {
  FiCheckCircle as CheckCircle,
  FiCornerUpLeft as CornerUpLeft,
  FiPackage as Package,
  FiTruck as Truck,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { Link } from "react-router-dom";
import { EmptyState, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { cairoYmd, fmtDay, fmtEGP } from "@/lib/format";
import { todayQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  icon: Icon,
  to,
  warn = false,
}: {
  label: string;
  value: number;
  icon: IconType;
  to?: string | undefined;
  warn?: boolean;
}) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn("mt-1 text-4xl font-semibold tnum", warn && "text-warning")}>{value}</p>
      </div>
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary",
          warn && "bg-warning-tint text-warning",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
    </div>
  );
  return to ? (
    <Link
      to={to}
      className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40"
    >
      {body}
    </Link>
  ) : (
    <Panel className="p-5">{body}</Panel>
  );
}

export function TodayPage() {
  const query = useQuery(todayQuery);

  return (
    <>
      <PageHeader
        title="Today"
        description={`${fmtDay(cairoYmd())} · Review today's workload, delivery progress, and each rider's delivery fees.`}
      />
      <Loading query={query}>
        {(today) => (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat
                label="Waiting (with sent back)"
                value={today.waiting}
                icon={Package}
                to="/assign"
              />
              <Stat
                label="Sent back"
                value={today.sentBack}
                icon={CornerUpLeft}
                to="/assign"
                warn={today.sentBack > 0}
              />
              <Stat label="With riders" value={today.withRiders} icon={Truck} />
              <Stat label="Delivered today" value={today.deliveredToday} icon={CheckCircle} />
            </div>
            <h2 className="mb-3 mt-10 text-xl font-semibold">Riders</h2>
            <Panel>
              {today.riders.length === 0 ? (
                <EmptyState
                  title="No active riders"
                  description="Add riders on the Accounts page."
                />
              ) : (
                <Table
                  head={
                    <>
                      <Th>Rider</Th>
                      <Th right>Orders in hand</Th>
                      <Th right>Delivered today</Th>
                      <Th right>Delivery fees today</Th>
                    </>
                  }
                >
                  {today.riders.map((rider) => (
                    <tr key={rider.id}>
                      <Td className="font-medium">{rider.name}</Td>
                      <Td right>{rider.inHand}</Td>
                      <Td right>{rider.delivered}</Td>
                      <Td right className="font-semibold">
                        {fmtEGP(rider.fees)}
                      </Td>
                    </tr>
                  ))}
                </Table>
              )}
            </Panel>
          </>
        )}
      </Loading>
    </>
  );
}
