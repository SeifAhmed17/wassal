import type { MyTrip } from "./types";

/** Every order the rider still has to deliver: those in the trip and those waiting for the next. */
export function openOrderIds(data: MyTrip) {
  const inTrip =
    data.trip?.stops.flatMap((stop) => stop.orders).filter((o) => o.status === "WithRider") ?? [];
  return [...inTrip, ...data.waiting].map((o) => o.id);
}

/** True when `now` has an id that `before` lacked. The first look (no `before`) never counts. */
export function gainedOrder(before: number[] | undefined, now: number[]) {
  return before !== undefined && now.some((id) => !before.includes(id));
}
