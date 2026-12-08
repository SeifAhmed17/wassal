import { useMutation, useQuery } from "@tanstack/react-query";
import {
  FiCheck as Check,
  FiMapPin as MapPin,
  FiNavigation as Navigation,
  FiPhone as Phone,
  FiXCircle as XCircle,
} from "react-icons/fi";
import { useState } from "react";
import { CityMap } from "@/components/app/city-map";
import { EmptyState, PageHeader, Panel, SubmitButton } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { routeRoads } from "@/lib/map-layout";
import { myTripQuery, useMapData } from "@/lib/queries";
import type { OrderView, Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DeliverDialog, NotDeliveredDialog } from "./order-dialogs";

const mapsUrl = (order: OrderView) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${order.address}, ${order.placeName}, Hurghada, Egypt`,
  )}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function TripPage() {
  const query = useQuery(myTripQuery);
  return (
    <div className="w-full">
      <Loading query={query}>
        {({ trip, waiting }) =>
          trip ? <OnTrip trip={trip} waiting={waiting} /> : <NoTrip waiting={waiting} />
        }
      </Loading>
    </div>
  );
}

function NoTrip({ waiting }: { waiting: OrderView[] }) {
  const start = useMutation({ mutationFn: () => api.post("/my/trip") });

  if (waiting.length === 0)
    return (
      <>
        <PageHeader
          title="My trip"
          description="Check for assigned deliveries here. Start a trip when you are ready to leave the shop."
        />
        <Panel>
          <EmptyState
            title="No orders right now"
            description="When your leader hands you orders, they show up here."
          />
        </Panel>
      </>
    );

  return (
    <>
      <PageHeader
        title="My trip"
        description={`You have ${plural(waiting.length, "order")}. Start the trip when you leave the shop: Wassal puts the stops in the best order.`}
      />
      <SubmitButton
        size="lg"
        className="h-14 w-full text-base"
        loading={start.isPending}
        animatedLabel="Start trip"
        onClick={() => start.mutate()}
      >
        <Navigation aria-hidden />
      </SubmitButton>
      <div className="mt-6">
        <OrderList orders={waiting} />
      </div>
    </>
  );
}

function OnTrip({ trip, waiting }: { trip: Trip; waiting: OrderView[] }) {
  const map = useMapData();
  // The backend sends no trip once every stop is done, so a next stop always exists here.
  const next = trip.stops.find((stop) => !stop.done);
  const completedStops = trip.stops.filter((stop) => stop.done).length;
  const progress = Math.round((completedStops / trip.stops.length) * 100);

  return (
    <div className="space-y-8">
      <PageHeader
        title="My trip"
        description="Follow your route, contact customers, and update each delivery as you go."
      />
      <section
        aria-label="Trip progress"
        className="rounded-2xl border border-primary/15 bg-primary-tint p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-fg-secondary">Trip progress</p>
            <p className="mt-1 text-lg font-semibold">
              {completedStops} of {trip.stops.length} stops completed
            </p>
          </div>
          <p className="text-2xl font-bold text-primary tnum">{progress}%</p>
        </div>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-card"
          role="progressbar"
          aria-label="Stops completed"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {plural(trip.stops.length - completedStops, "stop")} remaining · {trip.totalKm} km planned
        </p>
      </section>

      {next && (
        <section aria-labelledby="next-stop">
          <p className="text-sm font-semibold text-primary">
            Next stop · {next.number === 0 ? "near the shop" : `stop ${next.number}`}
          </p>
          <h2 id="next-stop" className="text-3xl font-semibold sm:text-4xl">
            {next.placeName}
          </h2>
          <div className="mt-4 space-y-4">
            {next.orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Route stops</h2>
        <Panel className="divide-y divide-border">
          {trip.stops.map((stop) => (
            <div
              key={stop.number}
              className={cn("flex items-center gap-3 p-4", stop === next && "bg-primary-tint")}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  stop.done
                    ? "bg-disabled/30 text-muted-foreground"
                    : "bg-primary text-primary-foreground",
                )}
              >
                {stop.done ? <Check className="size-4" aria-label="Done" /> : stop.number}
              </span>
              <div className="min-w-0">
                <p className={cn("font-medium", stop.done && "text-muted-foreground line-through")}>
                  {stop.placeName}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {stop.orders.map((order) => order.customer.name).join(", ")}
                </p>
              </div>
            </div>
          ))}
        </Panel>
      </section>

      {waiting.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Waiting for your next trip</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Handed to you while you were out. They join your next trip.
          </p>
          <OrderList orders={waiting} />
        </section>
      )}

      {map.data && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Map</h2>
          <Panel className="p-3">
            <CityMap
              places={map.data.places}
              roads={map.data.roads}
              highlight={trip.legs.flatMap((leg) => routeRoads(leg.places))}
              stops={trip.stops}
            />
          </Panel>
        </section>
      )}
    </div>
  );
}

/** One order of the next stop, with everything the rider needs at the door. */
function OrderCard({ order }: { order: OrderView }) {
  const [dialog, setDialog] = useState<"deliver" | "not" | null>(null);
  const close = () => setDialog(null);

  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold">{order.customer.name}</p>
          <p className="mt-1 text-base leading-6">{order.address}</p>
          <p className="text-sm text-muted-foreground">{order.placeName}</p>
        </div>
        <p className="shrink-0 text-right text-xl font-semibold tnum">
          {order.prepaid ? "Prepaid" : fmtEGP(order.total)}
        </p>
      </div>
      <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm">{order.description}</p>

      {order.status === "Delivered" ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
          <Check className="size-4" aria-hidden /> Delivered · collected{" "}
          {fmtEGP(order.collectedAmount ?? 0)}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href={`tel:${order.customer.phone}`}
            className={buttonVariants({ variant: "outline" })}
          >
            <Phone aria-hidden /> Call
          </a>
          <a
            href={mapsUrl(order)}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <MapPin aria-hidden /> Google Maps
          </a>
          <Button size="lg" animatedLabel="Delivered" onClick={() => setDialog("deliver")}>
            <Check aria-hidden />
          </Button>
          <Button
            size="lg"
            variant="outline"
            animatedLabel="Not delivered"
            onClick={() => setDialog("not")}
          >
            <XCircle aria-hidden />
          </Button>
        </div>
      )}

      {dialog === "deliver" && <DeliverDialog order={order} onClose={close} />}
      {dialog === "not" && <NotDeliveredDialog order={order} onClose={close} />}
    </Panel>
  );
}

function OrderList({ orders }: { orders: OrderView[] }) {
  return (
    <Panel className="divide-y divide-border">
      {orders.map((order) => (
        <div key={order.id} className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="font-medium">
              {order.customer.name}{" "}
              <span className="text-muted-foreground">· {order.placeName}</span>
            </p>
            <p className="truncate text-sm text-muted-foreground">{order.description}</p>
          </div>
          <p className="shrink-0 text-sm font-semibold tnum">
            {order.prepaid ? "Prepaid" : fmtEGP(order.total)}
          </p>
        </div>
      ))}
    </Panel>
  );
}
