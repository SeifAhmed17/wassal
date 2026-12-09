export type Role = "Leader" | "Rider";

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};

export type TokenResponse = { accessToken: string; user: Me };

export type UserView = { id: string; name: string; email: string; role: Role; active: boolean };

export type Place = { id: number; name: string };
export type Road = { from: number; to: number; km: number };
export type MapView = { places: Place[]; roads: Road[] };
export type RouteView = { places: number[]; distanceKm: number };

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
  sentBackBy: { id: string; name: string } | null;
};

export type Quote = { distanceKm: number; deliveryFee: number };

export type Trip = {
  stops: {
    number: number;
    placeId: number;
    placeName: string;
    done: boolean;
    orders: OrderView[];
  }[];
  legs: { places: number[] }[];
  totalKm: number;
};
export type MyTrip = { trip: Trip | null; waiting: OrderView[] };

export type HistoryDay = { date: string; orders: OrderView[]; collected: number };

export type TodayReport = {
  waiting: number;
  sentBack: number;
  withRiders: number;
  deliveredToday: number;
  riders: { id: string; name: string; inHand: number; delivered: number; fees: number }[];
};
export type RiderMoney = { id: string; name: string; delivered: number; fees: number };
export type SalesDay = { date: string; orders: number; sales: number };
