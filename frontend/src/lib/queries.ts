import { queryOptions, useQuery } from "@tanstack/react-query";
import { get } from "./api";
import type { MapView, MyTrip, TodayReport, UserView } from "./types";

/** Every account. The Accounts page shows them; the rider pickers filter them. */
export const usersQuery = queryOptions({
  queryKey: ["users"],
  queryFn: () => get<UserView[]>("/users"),
});

/** The rider's trip and waiting orders. The trip page and the "new order" toast share it. */
export const myTripQuery = queryOptions({
  queryKey: ["my-trip"],
  queryFn: () => get<MyTrip>("/my/trip"),
});

/** The leader's day. The Today page and the "sent back" toast share it. */
export const todayQuery = queryOptions({
  queryKey: ["reports", "today"],
  queryFn: () => get<TodayReport>("/reports/today"),
});

/** The city map never changes while the app runs, so it is fetched once. */
export const useMapData = () =>
  useQuery({
    queryKey: ["map"],
    queryFn: () => get<MapView>("/map"),
    staleTime: Infinity,
    refetchInterval: false,
  });

/** Every rider account, active or disabled (filters need old riders too). */
export const useRiders = () =>
  useQuery({ ...usersQuery, select: (users) => users.filter((u) => u.role === "Rider") });
