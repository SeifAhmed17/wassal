import { useMutation, useQuery } from "@tanstack/react-query";
import {
  FiDollarSign as DollarSign,
  FiEdit2 as Pencil,
  FiPlus as Plus,
  FiRotateCcw as RotateCcw,
  FiTrash2 as Trash2,
  FiX as X,
} from "react-icons/fi";
import { useState } from "react";
import { toast } from "react-toastify";
import { ConfirmDialog, EmptyState, PageHeader, Panel } from "@/components/app/common";
import { DatePicker } from "@/components/app/date-picker";
import { selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, get } from "@/lib/api";
import { cairoYmd, fmtEGP, fmtTime } from "@/lib/format";
import { useMapData, useRiders } from "@/lib/queries";
import { customerMatches } from "@/lib/schemas";
import type { OrderStatus, OrderView } from "@/lib/types";
import { EditOrderDialog, FixAmountDialog, NewOrderDialog } from "./order-form";

type Action = "cancel" | "delete" | "undeliver";

type Dialog =
  | { kind: "new" }
  | { kind: "edit"; order: OrderView }
  | { kind: "amount"; order: OrderView }
  | { kind: "confirm"; action: Action; order: OrderView }
  | null;

const CONFIRM: Record<Action, { title: string; text: string; label: string; done: string }> = {
  cancel: {
    title: "Cancel this order?",
    text: "It stays on the list as cancelled and leaves the rider's trip.",
    label: "Cancel order",
    done: "Order cancelled.",
  },
  delete: {
    title: "Delete this order?",
    text: "It is removed for good. Cancel it instead to keep a record.",
    label: "Delete order",
    done: "Order deleted.",
  },
  undeliver: {
    title: "Undo “delivered”?",
    text: "For a mistake: the order goes back to the same rider, not delivered yet, and its collected amount is cleared.",
    label: "Undo delivered",
    done: "The order is with the rider again.",
  },
};

const STATUS_OPTIONS: [OrderStatus | "", string][] = [
  ["", "All"],
  ["New", "Waiting"],
  ["WithRider", "With rider"],
  ["Delivered", "Delivered"],
  ["Cancelled", "Cancelled"],
];

export function OrdersPage() {
  const today = cairoYmd();
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState("");
  const [riderId, setRiderId] = useState("");
  const [customer, setCustomer] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const riders = useRiders();
  const map = useMapData();
  const orders = useQuery({
    queryKey: ["orders", date, status, riderId],
    queryFn: () =>
      get<OrderView[]>("/orders", {
        date,
        status: status || undefined,
        riderId: riderId || undefined,
      }),
  });
  const act = useMutation({
    mutationFn: ({ action, order }: { action: Action; order: OrderView }) =>
      action === "delete"
        ? api.delete(`/orders/${order.id}`)
        : api.post(`/orders/${order.id}/${action}`),
    onSuccess: (_data, { action }) => toast.success(CONFIRM[action].done),
  });
  const close = () => setDialog(null);
  const places = map.data?.places ?? [];

  return (
    <>
      <PageHeader
        title="Orders"
        actions={
          <Button
            animatedLabel="New order"
            onClick={() => setDialog({ kind: "new" })}
            disabled={!map.data}
          >
            <Plus aria-hidden />
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="orders-day">Day</Label>
          <DatePicker id="orders-day" value={date} max={today} onChange={setDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orders-status">Status</Label>
          <select
            id="orders-status"
            className={selectClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={label} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orders-rider">Rider</Label>
          <select
            id="orders-rider"
            className={selectClass}
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
          >
            <option value="">All</option>
            {riders.data?.map((rider) => (
              <option key={rider.id} value={rider.id}>
                {rider.name}
                {rider.active ? "" : " (disabled)"}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orders-customer">Customer</Label>
          <Input
            id="orders-customer"
            type="search"
            placeholder="Name or mobile"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
          />
        </div>
      </div>

      <Panel>
        <Loading query={orders}>
          {(day) => {
            // The day's orders are few, so the customer search filters them here.
            const list = day.filter((order) => customerMatches(order.customer, customer));
            return list.length === 0 ? (
              <EmptyState
                title="No orders"
                description="Nothing matches this day and these filters."
              />
            ) : (
              <Table
                head={
                  <>
                    <Th>Time</Th>
                    <Th>Customer</Th>
                    <Th>Area and address</Th>
                    <Th>Order</Th>
                    <Th right>Total</Th>
                    <Th>Rider</Th>
                    <Th>Status</Th>
                    <Th right>Actions</Th>
                  </>
                }
              >
                {list.map((order) => (
                  <tr key={order.id}>
                    <Td className="tnum">{fmtTime(order.createdAt)}</Td>
                    <Td>
                      <p className="font-medium">{order.customer.name}</p>
                      <p className="text-xs text-muted-foreground tnum">{order.customer.phone}</p>
                    </Td>
                    <Td>
                      <p>{order.placeName}</p>
                      <p className="max-w-[14rem] text-xs text-muted-foreground">{order.address}</p>
                    </Td>
                    <Td className="max-w-[16rem]">{order.description}</Td>
                    <Td right>
                      <p className="font-semibold">{fmtEGP(order.total)}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.prepaid ? "Prepaid" : `fee ${fmtEGP(order.deliveryFee)}`}
                      </p>
                    </Td>
                    <Td>{order.rider?.name ?? "—"}</Td>
                    <Td>
                      <StatusBadge order={order} />
                      {order.status === "New" && order.notDeliveredReason && (
                        <p className="mt-1 max-w-[14rem] text-xs text-warning">
                          {order.sentBackBy && `${order.sentBackBy.name}: `}“
                          {order.notDeliveredReason}”
                        </p>
                      )}
                      {order.status === "Delivered" && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          collected {fmtEGP(order.collectedAmount ?? 0)}
                        </p>
                      )}
                    </Td>
                    <Td right>
                      <RowActions order={order} open={setDialog} />
                    </Td>
                  </tr>
                ))}
              </Table>
            );
          }}
        </Loading>
      </Panel>

      {dialog?.kind === "new" && <NewOrderDialog places={places} onClose={close} />}
      {dialog?.kind === "edit" && (
        <EditOrderDialog order={dialog.order} places={places} onClose={close} />
      )}
      {dialog?.kind === "amount" && <FixAmountDialog order={dialog.order} onClose={close} />}
      {dialog?.kind === "confirm" && (
        <ConfirmDialog
          open
          onOpenChange={close}
          title={CONFIRM[dialog.action].title}
          description={CONFIRM[dialog.action].text}
          confirmLabel={CONFIRM[dialog.action].label}
          confirmIcon={
            dialog.action === "delete" ? (
              <Trash2 aria-hidden />
            ) : dialog.action === "cancel" ? (
              <X aria-hidden />
            ) : (
              <RotateCcw aria-hidden />
            )
          }
          destructive={dialog.action !== "undeliver"}
          onConfirm={() =>
            // A refusal is already shown as a toast by the mutation cache; the window just closes.
            act.mutateAsync({ action: dialog.action, order: dialog.order }).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function RowActions({ order, open }: { order: OrderView; open: (dialog: Dialog) => void }) {
  const live = order.status === "New" || order.status === "WithRider";
  const confirm = (action: Action) => open({ kind: "confirm", action, order });

  return (
    <div className="flex justify-end">
      <div
        role="group"
        aria-label={`Actions for ${order.customer.name}'s order`}
        className="inline-flex items-center gap-0.5 rounded-xl border border-border bg-muted/50 p-1"
      >
        {live && (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="size-9"
              title="Edit order"
              aria-label={`Edit order for ${order.customer.name}`}
              onClick={() => open({ kind: "edit", order })}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-9 text-warning hover:bg-warning/10 hover:text-warning"
              title="Cancel order"
              aria-label={`Cancel order for ${order.customer.name}`}
              onClick={() => confirm("cancel")}
            >
              <X aria-hidden />
            </Button>
          </>
        )}
        {order.status === "Delivered" && (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="size-9"
              title="Fix collected amount"
              aria-label={`Fix collected amount for ${order.customer.name}`}
              onClick={() => open({ kind: "amount", order })}
            >
              <DollarSign aria-hidden />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-9"
              title="Undo delivered"
              aria-label={`Undo delivery for ${order.customer.name}`}
              onClick={() => confirm("undeliver")}
            >
              <RotateCcw aria-hidden />
            </Button>
          </>
        )}
        {order.status !== "Delivered" && (
          <Button
            size="icon"
            variant="ghost"
            className="size-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
            title="Delete order"
            aria-label={`Delete order for ${order.customer.name}`}
            onClick={() => confirm("delete")}
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>
    </div>
  );
}
