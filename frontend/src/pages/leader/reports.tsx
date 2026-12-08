import { useQuery } from "@tanstack/react-query";
import {
  FiCalendar as CalendarDays,
  FiCheck as Check,
  FiChevronDown as ChevronDown,
} from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import { EmptyState, InlineAlert, PageHeader, Panel } from "@/components/app/common";
import { DatePicker } from "@/components/app/date-picker";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { get } from "@/lib/api";
import { addDaysYmd, cairoYmd, fmtDay, fmtEGP } from "@/lib/format";
import { firstError, salesRangeSchema } from "@/lib/schemas";
import type { RiderMoney, SalesDay } from "@/lib/types";

export function ReportsPage() {
  const today = cairoYmd();
  const [day, setDay] = useState(today);
  const [from, setFrom] = useState(addDaysYmd(today, -29));
  const [to, setTo] = useState(today);
  const [rangeOpen, setRangeOpen] = useState(false);
  const rangeRef = useRef<HTMLDivElement>(null);
  const rangeTriggerRef = useRef<HTMLButtonElement>(null);
  const problem = firstError(salesRangeSchema, { from, to });
  // The calendars only offer days that make a range: from ≤ to ≤ today, at most 366 days.
  const fromMin = addDaysYmd(to, -365);
  const yearOn = addDaysYmd(from, 365);
  const toMax = yearOn < today ? yearOn : today;

  useEffect(() => {
    if (!rangeOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rangeRef.current?.contains(event.target as Node)) setRangeOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRangeOpen(false);
        rangeTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [rangeOpen]);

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
      <PageHeader
        title="Reports"
        description="Review rider collections and compare daily sales for a selected date range. Dates use Cairo time."
      />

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
            <DatePicker id="money-day" value={day} max={today} onChange={setDay} />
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
          <div className="w-full space-y-1.5 sm:w-auto">
            <Label htmlFor="sales-date-range">Date range</Label>
            <div ref={rangeRef} className="relative">
              <Button
                ref={rangeTriggerRef}
                id="sales-date-range"
                type="button"
                variant="outline"
                className="w-full justify-between font-normal sm:min-w-72"
                aria-haspopup="dialog"
                aria-expanded={rangeOpen}
                onClick={() => setRangeOpen((open) => !open)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CalendarDays aria-hidden />
                  <span className="truncate">
                    From {fmtDay(from)} – To {fmtDay(to)}
                  </span>
                </span>
                <ChevronDown
                  className={`transition-transform ${rangeOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </Button>
              {rangeOpen && (
                <div
                  role="dialog"
                  aria-label="Choose daily sales date range"
                  className="absolute right-0 top-full z-30 mt-2 w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-4 shadow-lg"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="sales-from">From</Label>
                      <DatePicker
                        id="sales-from"
                        value={from}
                        min={fromMin}
                        max={to}
                        onChange={setFrom}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sales-to">To</Label>
                      <DatePicker
                        id="sales-to"
                        value={to}
                        min={from}
                        max={toMax}
                        onChange={setTo}
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setRangeOpen(false);
                        rangeTriggerRef.current?.focus();
                      }}
                    >
                      <Check aria-hidden />
                      Done
                    </Button>
                  </div>
                </div>
              )}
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
      footer={
        <tr className="bg-muted/60 font-semibold">
          <Td>Total</Td>
          <Td right>{delivered}</Td>
          <Td right>{fmtEGP(collected)}</Td>
        </tr>
      }
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <Td className="font-medium">{row.name}</Td>
          <Td right>{row.delivered}</Td>
          <Td right>{fmtEGP(row.collected)}</Td>
        </tr>
      ))}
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
      footer={
        <tr className="bg-muted/60 font-semibold">
          <Td>Total</Td>
          <Td right>{orders}</Td>
          <Td right>{fmtEGP(sales)}</Td>
          <Td />
        </tr>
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
    </Table>
  );
}
