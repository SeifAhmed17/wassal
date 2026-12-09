import { queryOptions, useQuery } from "@tanstack/react-query";
import { get } from "./api";
import type { MapView, MyTrip, TodayReport, UserView } from "./types";

export const usersQuery = queryOptions({
  queryKey: ["users"],
  queryFn: () => get<UserView[]>("/users"),
});

export const myTripQuery = queryOptions({
  queryKey: ["my-trip"],
  queryFn: () => get<MyTrip>("/my/trip"),
});

export const todayQuery = queryOptions({
  queryKey: ["reports", "today"],
  queryFn: () => get<TodayReport>("/reports/today"),
});

export const useMapData = () =>
  useQuery({
    queryKey: ["map"],
    queryFn: () => get<MapView>("/map"),
    staleTime: Infinity,
    refetchInterval: false,
  });

export const useRiders = () =>
  useQuery({ ...usersQuery, select: (users) => users.filter((u) => u.role === "Rider") });
