// The API's shapes (base /api/v1, camelCase, enums as strings, times as ISO UTC).

export type Role = "Leader" | "Rider";

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};

/** What login, refresh and change-password return. The refresh token is the HttpOnly cookie. */
export type TokenResponse = { accessToken: string; expiresAt: string; user: Me };

export type UserView = { id: string; name: string; email: string; role: Role; active: boolean };

export type Place = { id: number; name: string };
export type Road = { from: number; to: number; km: number };

export type MapView = {
  places: Place[];
  roads: Road[];
  order: number;
  size: number;
  maxEdges: number;
  density: number;
  densityKind: string;
};

export type RouteView = { places: number[]; distanceKm: number };
export type NetworkPart = { roads: Road[]; totalKm: number };
export type NetworkView = { prim: NetworkPart; kruskal: NetworkPart };

export type CustomerView = {
  id: number;
  name: string;
  phone: string;
  placeId: number;
  placeName: string;
  address: string;
  orderCount: number;
};

export type OrderStatus = "New" | "WithRider" | "Delivered" | "Cancelled";

export type OrderView = {
  id: number;
  createdAt: string;
  status: OrderStatus;
  customer: { id: number; name: string; phone: string };
  placeId: number;
  placeName: string;
  address: string;
  description: string;
  price: number;
  deliveryFee: number;
  total: number;
  distanceKm: number;
  prepaid: boolean;
  rider: { id: string; name: string } | null;
  collectedAmount: number | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  notDeliveredReason: string | null;
  tripStop: number | null;
};

export type Quote = { distanceKm: number; deliveryFee: number };

export type TripStop = {
  number: number;
  placeId: number;
  placeName: string;
  done: boolean;
  orders: OrderView[];
};
export type TripLeg = { from: number; to: number; places: number[]; km: number };
export type Trip = {
  id: number;
  startedAt: string;
  stops: TripStop[];
  legs: TripLeg[];
  totalKm: number;
};
export type MyTrip = { trip: Trip | null; waiting: OrderView[] };

export type HistoryDay = { date: string; orders: OrderView[]; collected: number };

export type TodayReport = {
  waiting: number;
  sentBack: number;
  withRiders: number;
  deliveredToday: number;
  riders: { id: string; name: string; inHand: number; delivered: number; collected: number }[];
};
export type RiderMoney = { id: string; name: string; delivered: number; collected: number };
export type SalesDay = { date: string; orders: number; sales: number };
