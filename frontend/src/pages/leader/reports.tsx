import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, InlineAlert, PageHeader, Panel } from "@/components/app/common";
import { DatePicker } from "@/components/app/date-picker";
import { selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { Label } from "@/components/ui/label";
import { get } from "@/lib/api";
import { addDaysYmd, cairoYmd, fmtDay, fmtEGP } from "@/lib/format";
import { useMapData, useRiders } from "@/lib/queries";
import { dayRangeSchema, firstError } from "@/lib/schemas";
import type { RiderMoney, SalesDay } from "@/lib/types";
import { cn } from "@/lib/utils";

type Days = { from: string; to: string };
type Option = { value: string; label: string };

export function ReportsPage() {
  const today = cairoYmd();
  const [moneyDays, setMoneyDays] = useState<Days>({ from: today, to: today });
  const [moneyArea, setMoneyArea] = useState("");
  const [salesDays, setSalesDays] = useState<Days>({ from: addDaysYmd(today, -29), to: today });
  const [salesRider, setSalesRider] = useState("");
  const [salesArea, setSalesArea] = useState("");
  const moneyProblem = firstError(dayRangeSchema, moneyDays);
  const salesProblem = firstError(dayRangeSchema, salesDays);

  const riders = useRiders();
  const map = useMapData();
  const riderOptions = (riders.data ?? []).map((rider) => ({
    value: rider.id,
    label: rider.active ? rider.name : `${rider.name} (disabled)`,
  }));
  const areaOptions = (map.data?.places ?? []).map((place) => ({
    value: String(place.id),
    label: place.name,
  }));

  const money = useQuery({
    queryKey: ["reports", "riders", moneyDays, moneyArea],
    queryFn: () =>
      get<RiderMoney[]>("/reports/riders", { ...moneyDays, placeId: moneyArea || undefined }),
    enabled: moneyProblem === null,
  });
  const sales = useQuery({
    queryKey: ["reports", "sales", salesDays, salesRider, salesArea],
    queryFn: () =>
      get<SalesDay[]>("/reports/daily-sales", {
        ...salesDays,
        riderId: salesRider || undefined,
        placeId: salesArea || undefined,
      }),
    enabled: salesProblem === null,
  });

  return (
    <>
      <PageHeader title="Reports" />

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-semibold">Rider money</h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <DayRange id="money" days={moneyDays} today={today} onChange={setMoneyDays} />
            <Filter
              id="money-area"
              label="Area"
              value={moneyArea}
              options={areaOptions}
              onChange={setMoneyArea}
            />
          </div>
        </div>
        {moneyProblem ? (
          <InlineAlert tone="warning" title={moneyProblem} />
        ) : (
          <Panel>
            <Loading query={money}>{(rows) => <RiderMoneyTable rows={rows} />}</Loading>
          </Panel>
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-semibold">Daily sales</h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <DayRange id="sales" days={salesDays} today={today} onChange={setSalesDays} />
            <Filter
              id="sales-rider"
              label="Rider"
              value={salesRider}
              options={riderOptions}
              onChange={setSalesRider}
            />
            <Filter
              id="sales-area"
              label="Area"
              value={salesArea}
              options={areaOptions}
              onChange={setSalesArea}
            />
          </div>
        </div>
        {salesProblem ? (
          <InlineAlert tone="warning" title={salesProblem} />
        ) : (
          <Panel>
            <Loading query={sales}>{(rows) => <SalesTable rows={rows} />}</Loading>
          </Panel>
        )}
      </section>
    </>
  );
}

/** From and To boxes whose calendars only offer days that make a range: from ≤ to ≤ today, at most 366 days. */
function DayRange({
  id,
  days,
  today,
  onChange,
}: {
  id: string;
  days: Days;
  today: string;
  onChange: (days: Days) => void;
}) {
  const yearOn = addDaysYmd(days.from, 365);
  return (
    <>
      <div className="flex items-center gap-1">
        <Label htmlFor={`${id}-from`} className="shrink-0">
          From
        </Label>
        <DatePicker
          id={`${id}-from`}
          value={days.from}
          min={addDaysYmd(days.to, -365)}
          max={days.to}
          onChange={(from) => onChange({ ...days, from })}
        />
      </div>
      <div className="flex items-center gap-1">
        <Label htmlFor={`${id}-to`} className="shrink-0">
          To
        </Label>
        <DatePicker
          id={`${id}-to`}
          value={days.to}
          min={days.from}
          max={yearOn < today ? yearOn : today}
          onChange={(to) => onChange({ ...days, to })}
        />
      </div>
    </>
  );
}

/** A labelled drop-down whose first choice, All, means no filter. */
function Filter({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <Label htmlFor={id} className="shrink-0">
        {label}
      </Label>
      <select
        id={id}
        className={cn(selectClass, "w-auto")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function RiderMoneyTable({ rows }: { rows: RiderMoney[] }) {
  if (rows.length === 0) return <EmptyState title="No deliveries in these days" />;
  const delivered = rows.reduce((sum, row) => sum + row.delivered, 0);
  const fees = rows.reduce((sum, row) => sum + row.fees, 0);
  return (
    <Table
      head={
        <>
          <Th>Rider</Th>
          <Th right>Delivered</Th>
          <Th right>Delivery fees</Th>
        </>
      }
      footer={
        <tr className="bg-muted/60 font-semibold">
          <Td>Total</Td>
          <Td right>{delivered}</Td>
          <Td right>{fmtEGP(fees)}</Td>
        </tr>
      }
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <Td className="font-medium">{row.name}</Td>
          <Td right>{row.delivered}</Td>
          <Td right>{fmtEGP(row.fees)}</Td>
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
