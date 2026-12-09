import { describe, expect, it } from "vitest";
import { PLACES_AT, roadKey, routeRoads } from "./map-layout";

describe("map layout", () => {
  it("turns a route into the roads it walks", () => {
    expect(routeRoads([0, 1, 2])).toEqual(["0-1", "1-2"]);
  });

  it("names a road the same whichever way it is walked", () => {
    expect(routeRoads([3, 0])).toEqual(["0-3"]);
    expect(roadKey(14, 2)).toBe(roadKey(2, 14));
  });

  it("gives no roads for a route of one area or none", () => {
    expect(routeRoads([5])).toEqual([]);
    expect(routeRoads([])).toEqual([]);
  });

  it("draws a whole trip from its legs", () => {
    const legs = [{ places: [0, 1] }, { places: [1, 2, 10] }, { places: [10, 2, 14, 0] }];
    expect(legs.flatMap((leg) => routeRoads(leg.places))).toEqual([
      "0-1",
      "1-2",
      "2-10",
      "2-10",
      "2-14",
      "0-14",
    ]);
  });

  it("puts each of the 15 areas in Hurghada", () => {
    for (let id = 0; id <= 14; id++) {
      const at = PLACES_AT[id]!;
      expect(at.lat).toBeGreaterThan(26.9);
      expect(at.lat).toBeLessThan(27.5);
      expect(at.lng).toBeGreaterThan(33.6);
      expect(at.lng).toBeLessThan(34);
    }
  });
});
