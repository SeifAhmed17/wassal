import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, InlineAlert, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { get } from "@/lib/api";
import { addDaysYmd, cairoYmd, clampDay, fmtDay, fmtEGP } from "@/lib/format";
import { firstError, salesRangeSchema } from "@/lib/schemas";
import type { RiderMoney, SalesDay } from "@/lib/types";

export function ReportsPage() {
  const today = cairoYmd();
  const [day, setDay] = useState(today);
  const [from, setFrom] = useState(addDaysYmd(today, -29));
  const [to, setTo] = useState(today);
  const problem = firstError(salesRangeSchema, { from, to });
  // The pickers only offer days that make a range: from ≤ to ≤ today, at most 366 days.
  // A day typed outside them is brought back in when the field is left.
  const fromMin = addDaysYmd(to, -365);
  const yearOn = addDaysYmd(from, 365);
  const toMax = yearOn < today ? yearOn : today;

  const money = useQuery({
    queryKey: ["reports", "riders", day],
    queryFn: () => get<RiderMoney[]>("/reports/riders", { date: day }),
  });
  const sales = useQuery({
    queryKey: ["reports", "sales", from, to],
    queryFn: () => get<SalesDay[]>("/reports/daily-sales", { from, to }),
    enabled: problem === null,
  });

  return (
    <>
      <PageHeader title="Reports" description="Every day here is a day in Cairo time." />

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Rider money</h2>
            <p className="text-sm text-muted-foreground">
              What each rider delivered and collected.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="money-day">Day</Label>
            <Input
              id="money-day"
              type="date"
              value={day}
              max={today}
              onChange={(e) => setDay(e.target.value || today)}
              onBlur={() => setDay(clampDay(day, "", today))}
            />
          </div>
        </div>
        <Panel>
          <Loading query={money}>{(rows) => <RiderMoneyTable rows={rows} />}</Loading>
        </Panel>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Daily sales</h2>
            <p className="text-sm text-muted-foreground">
              Price plus fee of the orders delivered each day, prepaid ones included.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sales-from">From</Label>
              <Input
                id="sales-from"
                type="date"
                value={from}
                min={fromMin}
                max={to}
                onChange={(e) => setFrom(e.target.value || from)}
                onBlur={() => setFrom(clampDay(from, fromMin, to))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sales-to">To</Label>
              <Input
                id="sales-to"
                type="date"
                value={to}
                min={from}
                max={toMax}
                onChange={(e) => setTo(e.target.value || to)}
                onBlur={() => setTo(clampDay(to, from, toMax))}
              />
            </div>
          </div>
        </div>
        {problem ? (
          <InlineAlert tone="warning" title={problem} />
        ) : (
          <Panel>
            <Loading query={sales}>{(rows) => <SalesTable rows={rows} />}</Loading>
          </Panel>
        )}
      </section>
    </>
  );
}

function RiderMoneyTable({ rows }: { rows: RiderMoney[] }) {
  if (rows.length === 0) return <EmptyState title="No deliveries that day" />;
  const delivered = rows.reduce((sum, row) => sum + row.delivered, 0);
  const collected = rows.reduce((sum, row) => sum + row.collected, 0);
  return (
    <Table
      head={
        <>
          <Th>Rider</Th>
          <Th right>Delivered</Th>
          <Th right>Collected</Th>
        </>
      }
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <Td className="font-medium">{row.name}</Td>
          <Td right>{row.delivered}</Td>
          <Td right>{fmtEGP(row.collected)}</Td>
        </tr>
      ))}
      <tr className="bg-slate-50/60 font-semibold">
        <Td>Total</Td>
        <Td right>{delivered}</Td>
        <Td right>{fmtEGP(collected)}</Td>
      </tr>
    </Table>
  );
}

function SalesTable({ rows }: { rows: SalesDay[] }) {
  const top = Math.max(1, ...rows.map((row) => row.sales));
  const orders = rows.reduce((sum, row) => sum + row.orders, 0);
  const sales = rows.reduce((sum, row) => sum + row.sales, 0);
  return (
    <Table
      head={
        <>
          <Th>Day</Th>
          <Th right>Orders</Th>
          <Th right>Sales</Th>
          <Th className="w-1/3">
            <span className="sr-only">Bar</span>
          </Th>
        </>
      }
    >
      {rows.map((row) => (
        <tr key={row.date}>
          <Td className="whitespace-nowrap">{fmtDay(row.date)}</Td>
          <Td right>{row.orders}</Td>
          <Td right>{fmtEGP(row.sales)}</Td>
          <Td>
            <div
              className="h-2 rounded-full bg-primary/80"
              style={{ width: `${(row.sales / top) * 100}%` }}
            />
          </Td>
        </tr>
      ))}
      <tr className="bg-slate-50/60 font-semibold">
        <Td>Total</Td>
        <Td right>{orders}</Td>
        <Td right>{fmtEGP(sales)}</Td>
        <Td />
      </tr>
    </Table>
  );
}
