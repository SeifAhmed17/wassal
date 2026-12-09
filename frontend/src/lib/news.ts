import type { MyTrip } from "./types";

export function openOrderIds(data: MyTrip) {
  const inTrip =
    data.trip?.stops.flatMap((stop) => stop.orders).filter((o) => o.status === "WithRider") ?? [];
  return [...inTrip, ...data.waiting].map((o) => o.id);
}

export const gainedOrder = (before: number[] | undefined, now: number[]) =>
  before !== undefined && now.some((id) => !before.includes(id));
