import { useQuery } from "@tanstack/react-query";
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
  to,
  warn = false,
}: {
  label: string;
  value: number;
  to?: string | undefined;
  warn?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-4xl font-semibold tnum", warn && "text-warning")}>{value}</p>
    </>
  );
  return to ? (
    <Link
      to={to}
      className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:border-primary/40"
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
      <PageHeader title="Today" description={fmtDay(cairoYmd())} />
      <Loading query={query}>
        {(today) => (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Waiting (with sent back)" value={today.waiting} to="/assign" />
              <Stat
                label="Sent back"
                value={today.sentBack}
                to="/assign"
                warn={today.sentBack > 0}
              />
              <Stat label="With riders" value={today.withRiders} />
              <Stat label="Delivered today" value={today.deliveredToday} />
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
                      <Th right>Collected today</Th>
                    </>
                  }
                >
                  {today.riders.map((rider) => (
                    <tr key={rider.id}>
                      <Td className="font-medium">{rider.name}</Td>
                      <Td right>{rider.inHand}</Td>
                      <Td right>{rider.delivered}</Td>
                      <Td right className="font-semibold">
                        {fmtEGP(rider.collected)}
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
