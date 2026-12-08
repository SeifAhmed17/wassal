import { useMutation, useQuery } from "@tanstack/react-query";
import { FiChevronDown as ChevronDown, FiSend as Send, FiX as X } from "react-icons/fi";
import { useState } from "react";
import { toast } from "react-toastify";
import { EmptyState, PageHeader, Pager, Panel, SubmitButton } from "@/components/app/common";
import { selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api, get } from "@/lib/api";
import { cn } from "@/lib/utils";
import { cairoYmd, fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import { useRiders } from "@/lib/queries";
import { assignSchema, firstError } from "@/lib/schemas";
import type { OrderView } from "@/lib/types";

/** The server sorts by area; this keeps that order and groups the orders under each area. */
function byArea(orders: OrderView[]) {
  const groups = new Map<string, OrderView[]>();
  for (const order of orders) {
    const rows = groups.get(order.placeName);
    if (rows) rows.push(order);
    else groups.set(order.placeName, [order]);
  }
  return [...groups];
}

const plural = (n: number) => `${n} order${n === 1 ? "" : "s"}`;
const checkbox = "size-5 accent-primary disabled:cursor-not-allowed disabled:opacity-40";

export function AssignPage() {
  const open = useQuery({
    queryKey: ["orders", "open"],
    queryFn: () => get<OrderView[]>("/orders/open"),
  });
  const riders = useRiders();
  const [picked, setPicked] = useState<number[]>([]);
  const [riderId, setRiderId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // Areas start closed: the leader opens the ones he wants to look into.
  const [openAreas, setOpenAreas] = useState<string[]>([]);
  const active = riders.data?.filter((rider) => rider.active) ?? [];
  // Only waiting orders can be picked: one already with a rider stays with him.
  const waitingIds = new Set(open.data?.filter((order) => !order.rider).map((order) => order.id));
  const chosen = picked.filter((id) => waitingIds.has(id));
  const rider = active.find((r) => r.id === riderId);
  const riderName = rider?.name ?? "";
  const chosenRider = rider?.id ?? "";
  const problem = firstError(assignSchema, { orderIds: chosen, riderId: chosenRider });

  const assign = useMutation({
    mutationFn: (body: { orderIds: number[]; riderId: string }) => api.post("/orders/assign", body),
  });

  const pick = (ids: number[], on: boolean) =>
    setPicked((now) =>
      on ? [...new Set([...now, ...ids])] : now.filter((id) => !ids.includes(id)),
    );
  const toggleArea = (area: string) =>
    setOpenAreas((now) => (now.includes(area) ? now.filter((a) => a !== area) : [...now, area]));

  return (
    <>
      <PageHeader title="Assign" />

      <Panel className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[14rem] flex-1 space-y-1.5">
          <Label htmlFor="assign-rider">Rider</Label>
          <select
            id="assign-rider"
            className={selectClass}
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
          >
            <option value="">Choose a rider</option>
            {active.map((rider) => (
              <option key={rider.id} value={rider.id}>
                {rider.name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton
          loading={assign.isPending}
          disabled={problem !== null}
          animatedLabel="Assign"
          onClick={() => {
            // The name is read now, so changing the dropdown while the request runs cannot change the toast.
            const name = riderName;
            const count = chosen.length;
            assign.mutate(
              { orderIds: chosen, riderId: chosenRider },
              {
                onSuccess: () => {
                  toast.success(`${plural(count)} handed to ${name}.`);
                  setPicked([]);
                },
              },
            );
          }}
        >
          <Send aria-hidden />
        </SubmitButton>
        {chosen.length > 0 && (
          <Button variant="ghost" onClick={() => setPicked([])}>
            <X aria-hidden />
            Clear
          </Button>
        )}
      </Panel>

      <Panel>
        <Loading query={open}>
          {(orders) => {
            // Each area is one row of the table, so the pages count areas.
            const areas = byArea(orders);
            const pageCount = Math.max(1, Math.ceil(areas.length / pageSize));
            const currentPage = Math.min(page, pageCount);
            const groups = areas.slice((currentPage - 1) * pageSize, currentPage * pageSize);

            return orders.length === 0 ? (
              <EmptyState
                title="Nothing to assign"
                description="New orders show up here until they are delivered or cancelled."
              />
            ) : (
              <>
                <Table
                  pagination={false}
                  head={
                    <>
                      <Th>
                        <span className="sr-only">Pick</span>
                      </Th>
                      <Th>Customer</Th>
                      <Th>Order</Th>
                      <Th right>Total</Th>
                      <Th>Now</Th>
                      <Th>Taken</Th>
                    </>
                  }
                >
                  {groups.flatMap(([area, rows]) => {
                    const ids = rows.filter((order) => !order.rider).map((order) => order.id);
                    const isOpen = openAreas.includes(area);
                    return [
                      <tr key={`area-${area}`} className="bg-muted">
                        <Td>
                          <input
                            type="checkbox"
                            className={checkbox}
                            aria-label={`Pick every order in ${area}`}
                            checked={ids.length > 0 && ids.every((id) => picked.includes(id))}
                            disabled={ids.length === 0}
                            onChange={(e) => pick(ids, e.target.checked)}
                          />
                        </Td>
                        <Td colSpan={5} className="p-0">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => toggleArea(area)}
                            className="flex w-full items-center gap-2 px-4 py-3 text-left font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                          >
                            <ChevronDown
                              aria-hidden
                              className={cn(
                                "size-4 shrink-0 transition-transform",
                                !isOpen && "-rotate-90",
                              )}
                            />
                            {area} · {plural(rows.length)}
                          </button>
                        </Td>
                      </tr>,
                      ...(isOpen ? rows : []).map((order) => (
                        <tr key={order.id}>
                          <Td>
                            <input
                              type="checkbox"
                              className={checkbox}
                              aria-label={
                                order.rider
                                  ? `The order for ${order.customer.name} is already with ${order.rider.name}`
                                  : `Pick the order for ${order.customer.name}`
                              }
                              title={order.rider ? `Already with ${order.rider.name}` : undefined}
                              checked={!order.rider && picked.includes(order.id)}
                              disabled={order.rider !== null}
                              onChange={(e) => pick([order.id], e.target.checked)}
                            />
                          </Td>
                          <Td>
                            <p className="font-medium">{order.customer.name}</p>
                            <p className="max-w-[16rem] text-xs text-muted-foreground">
                              {order.address}
                            </p>
                          </Td>
                          <Td className="max-w-[16rem]">{order.description}</Td>
                          <Td right>{order.prepaid ? "Prepaid" : fmtEGP(order.total)}</Td>
                          <Td>
                            {order.rider ? (
                              `With ${order.rider.name}`
                            ) : (
                              <StatusBadge order={order} />
                            )}
                            {order.status === "New" && order.notDeliveredReason && (
                              <p className="mt-1 max-w-[14rem] text-xs text-warning">
                                {order.sentBackBy && `${order.sentBackBy.name}: `}“
                                {order.notDeliveredReason}”
                              </p>
                            )}
                          </Td>
                          <Td className="whitespace-nowrap text-xs text-muted-foreground">
                            {fmtDay(cairoYmd(new Date(order.createdAt)))} {fmtTime(order.createdAt)}
                          </Td>
                        </tr>
                      )),
                    ];
                  })}
                </Table>
                <Pager
                  page={currentPage}
                  pageSize={pageSize}
                  totalCount={areas.length}
                  onPage={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                />
              </>
            );
          }}
        </Loading>
      </Panel>
    </>
  );
}
