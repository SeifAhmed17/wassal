import { describe, expect, it } from "vitest";
import { gainedOrder, openOrderIds } from "./news";
import type { MyTrip, OrderView } from "./types";

const order = (id: number, status: OrderView["status"]): OrderView => ({
  id,
  createdAt: "2026-12-07T08:00:00Z",
  status,
  customer: { id: 1, name: "Mona Ali", phone: "01000000000" },
  placeId: 1,
  placeName: "El Dahar",
  address: "Street 5",
  description: "Medicine",
  price: 100,
  deliveryFee: 21,
  total: 121,
  distanceKm: 3,
  prepaid: false,
  rider: { id: "r1", name: "Rider One" },
  collectedAmount: null,
  deliveredAt: null,
  cancelledAt: null,
  notDeliveredReason: null,
  sentBackBy: null,
  tripStop: null,
});

describe("new order detection", () => {
  it("counts the trip's undelivered orders and the waiting ones", () => {
    const data: MyTrip = {
      trip: {
        id: 1,
        startedAt: "2026-12-07T09:00:00Z",
        totalKm: 6,
        legs: [],
        stops: [
          {
            number: 1,
            placeId: 1,
            placeName: "El Dahar",
            done: false,
            orders: [order(1, "Delivered"), order(2, "WithRider")],
          },
        ],
      },
      waiting: [order(3, "WithRider")],
    };
    expect(openOrderIds(data)).toEqual([2, 3]);
    expect(openOrderIds({ trip: null, waiting: [] })).toEqual([]);
  });

  it("speaks only when an id appears that was not there before", () => {
    expect(gainedOrder(undefined, [1, 2])).toBe(false);
    expect(gainedOrder([1, 2], [1, 2])).toBe(false);
    expect(gainedOrder([1, 2], [2])).toBe(false);
    expect(gainedOrder([1], [1, 3])).toBe(true);
  });
});
