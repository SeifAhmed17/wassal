/** The drawing's size in SVG units; the text sizes are in the same units. */
export const MAP_SIZE = { width: 420, height: 740 };
export const FONT = { name: 16, km: 14 };
export const MAP_CENTER = { latitude: 27.2578957, longitude: 33.8116067, zoom: 12 };
export const OPEN_STREET_MAP_URL = `https://www.openstreetmap.org/#map=${MAP_CENTER.zoom}/${MAP_CENTER.latitude}/${MAP_CENTER.longitude}`;

type Side = "above" | "below" | "left" | "right";
type Spot = { x: number; y: number; label?: Side };

/**
 * Where each area is drawn, by place id, and which side its name goes on (below unless said).
 * A diagram of Hurghada with north at the top: the order of the areas and which of them lie on
 * the coast follow the real city, but the crowded centre is spread out so every name fits. No
 * road crosses another, passes through an area or covers a name; map-layout.test.ts checks it.
 */
export const PLACE_POSITIONS: Readonly<Record<number, Spot>> = {
  8: { x: 220, y: 40, label: "above" }, // El Gouna
  7: { x: 260, y: 135, label: "left" }, // El Ahyaa
  0: { x: 170, y: 225, label: "left" }, // Shop
  1: { x: 320, y: 245, label: "right" }, // El Dahar
  14: { x: 220, y: 305 }, // El Helal
  2: { x: 320, y: 345, label: "right" }, // Sakkala
  10: { x: 370, y: 390 }, // Marina
  9: { x: 120, y: 400, label: "left" }, // Mubarak 6
  3: { x: 260, y: 440, label: "right" }, // El Kawther
  4: { x: 355, y: 500, label: "left" }, // El Mamsha
  6: { x: 200, y: 505, label: "left" }, // Airport
  5: { x: 95, y: 565 }, // Hurghada University
  11: { x: 265, y: 580, label: "right" }, // Senzo Mall
  12: { x: 340, y: 635, label: "left" }, // Sahl Hasheesh
  13: { x: 365, y: 705, label: "left" }, // Makadi
};

/** The coast from north to south. The real one runs south-east, from El Gouna down to Makadi. */
export const COAST = [
  { x: 235, y: 0 },
  { x: 300, y: 140 },
  { x: 372, y: 250 },
  { x: 385, y: 330 },
  { x: 387, y: 480 },
  { x: 392, y: 620 },
  { x: 398, y: 740 },
];

/** The Red Sea: everything east of the coast. */
export const SEA_PATH = `M ${COAST.map((p) => `${p.x} ${p.y}`).join(" L ")} L ${MAP_SIZE.width} ${MAP_SIZE.height} L ${MAP_SIZE.width} 0 Z`;

/** Where a place's name is written: its anchor point and how the text hangs from it. */
export function labelAt({ x, y, label = "below" }: Spot) {
  if (label === "above") return { x, y: y - 21, anchor: "middle" } as const;
  if (label === "left") return { x: x - 21, y: y + 6, anchor: "end" } as const;
  if (label === "right") return { x: x + 21, y: y + 6, anchor: "start" } as const;
  return { x, y: y + 31, anchor: "middle" } as const;
}

/** One key per road, the same whichever way it is walked. */
export const roadKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** The roads a route walks, from its list of areas: [0, 1, 2] walks 0-1 then 1-2. */
export function routeRoads(places: number[]) {
  return places.slice(1).map((place, i) => roadKey(places[i]!, place));
}
