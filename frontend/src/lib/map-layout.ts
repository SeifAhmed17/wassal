import type { Road } from "./types";

export const MAP_SIZE = { width: 520, height: 800 };

/**
 * Where each area is drawn, by place id. A diagram of Hurghada, not a real map: El Gouna in the
 * north (top), Makadi in the south (bottom), the Red Sea on the east (right).
 */
export const PLACE_POSITIONS: Readonly<Record<number, { x: number; y: number }>> = {
  8: { x: 150, y: 60 }, // El Gouna
  7: { x: 210, y: 190 }, // El Ahyaa
  0: { x: 300, y: 255 }, // Shop
  1: { x: 345, y: 305 }, // El Dahar
  14: { x: 250, y: 320 }, // El Helal
  10: { x: 425, y: 365 }, // Marina
  2: { x: 340, y: 385 }, // Sakkala
  3: { x: 280, y: 445 }, // El Kawther
  9: { x: 160, y: 450 }, // Mubarak 6
  4: { x: 395, y: 480 }, // El Mamsha
  6: { x: 225, y: 525 }, // Airport
  5: { x: 105, y: 565 }, // Hurghada University
  11: { x: 300, y: 605 }, // Senzo Mall
  12: { x: 360, y: 690 }, // Sahl Hasheesh
  13: { x: 330, y: 760 }, // Makadi
};

/** The Red Sea along the east side. */
export const SEA_PATH = "M 440 0 L 480 300 L 455 520 L 420 800 L 520 800 L 520 0 Z";

/** One key per road, the same whichever way it is walked. */
export const roadKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** The roads a route walks, from its list of areas: [0, 1, 2] walks 0-1 then 1-2. */
export function routeRoads(places: number[]) {
  return places.slice(1).map((place, i) => roadKey(places[i]!, place));
}

/** The keys of a list of roads, for the cheapest-network drawing. */
export const roadKeys = (roads: Road[]) => roads.map((road) => roadKey(road.from, road.to));
