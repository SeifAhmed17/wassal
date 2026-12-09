import { describe, expect, it } from "vitest";
import { COAST, FONT, MAP_SIZE, PLACE_POSITIONS, labelAt, roadKey, routeRoads } from "./map-layout";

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

  it("has a position for each of the 15 areas", () => {
    for (let id = 0; id <= 14; id++) expect(PLACE_POSITIONS[id]).toBeDefined();
  });
});

// The drawing checks below use the real map, copied from backend/Data/MapData.cs.
const NAMES = [
  "Shop",
  "El Dahar",
  "Sakkala",
  "El Kawther",
  "El Mamsha",
  "Hurghada University",
  "Airport",
  "El Ahyaa",
  "El Gouna",
  "Mubarak 6",
  "Marina",
  "Senzo Mall",
  "Sahl Hasheesh",
  "Makadi",
  "El Helal",
];
const ROADS: [number, number, number][] = [
  [0, 1, 1],
  [0, 14, 2],
  [0, 7, 19],
  [1, 2, 4],
  [1, 14, 3],
  [1, 7, 19],
  [7, 8, 14],
  [14, 2, 6],
  [2, 10, 1],
  [2, 3, 6],
  [10, 3, 7],
  [3, 4, 1],
  [3, 6, 5],
  [3, 9, 6],
  [9, 6, 7],
  [9, 5, 30],
  [5, 6, 25],
  [4, 11, 16],
  [6, 11, 13],
  [5, 11, 39],
  [11, 12, 12],
  [12, 13, 15],
];

type Point = { x: number; y: number };
type Box = { left: number; right: number; top: number; bottom: number };

const at = (id: number) => PLACE_POSITIONS[id]!;
const mid = (a: number, b: number) => ({ x: (at(a).x + at(b).x) / 2, y: (at(a).y + at(b).y) / 2 });
const dot = ({ x, y }: Point): Box => ({
  left: x - 15,
  right: x + 15,
  top: y - 15,
  bottom: y + 15,
});

/** A rough box around a line of text: 0.58 em a letter, cap height above the baseline. */
function textBox(x: number, baseline: number, text: string, size: number, anchor = "middle"): Box {
  const width = text.length * size * 0.58;
  const left = anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return { left, right: left + width, top: baseline - size * 0.72, bottom: baseline + size * 0.22 };
}
const nameBox = (id: number) => {
  const label = labelAt(at(id));
  return textBox(label.x, label.y, NAMES[id]!, FONT.name, label.anchor);
};
const kmBox = ([a, b, km]: [number, number, number]) =>
  textBox(mid(a, b).x, mid(a, b).y + FONT.km * 0.35, String(km), FONT.km);

const overlap = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const turn = (a: Point, b: Point, c: Point) =>
  Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
const crosses = (a: Point, b: Point, c: Point, d: Point) =>
  turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;

function distance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
}

function cutsBox(a: Point, b: Point, box: Box) {
  const inside = (p: Point) =>
    p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom;
  const corners = [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom },
  ];
  return inside(a) || inside(b) || corners.some((c, i) => crosses(a, b, c, corners[(i + 1) % 4]!));
}

/** Where the coast is at height y: the sea is everything to its right. */
function coastX(y: number) {
  const i = COAST.findIndex((p) => p.y >= y);
  if (i <= 0) return COAST[0]!.x;
  const [a, b] = [COAST[i - 1]!, COAST[i]!];
  return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
}

const ids = NAMES.map((_, id) => id);
const label = (road: [number, number, number]) => `${NAMES[road[0]]}–${NAMES[road[1]]}`;

describe("map drawing", () => {
  it("follows the real city: the coast runs south-east, the order north to south holds", () => {
    expect(COAST.at(-1)!.x).toBeGreaterThan(COAST[0]!.x);
    const coastal = [8, 7, 1, 10, 4, 12, 13];
    expect(coastal.filter((id) => coastX(at(id).y) - at(id).x > 60).map((id) => NAMES[id])).toEqual(
      [],
    );
    const northToSouth = [8, 7, 0, 1, 14, 2, 3, 6, 5, 11, 12, 13];
    const outOfOrder = northToSouth.filter(
      (id, i) => i > 0 && at(northToSouth[i - 1]!).y >= at(id).y,
    );
    expect(outOfOrder.map((id) => NAMES[id])).toEqual([]);
  });

  it("keeps every area on land and every name inside the picture", () => {
    const wrong = ids.filter((id) => {
      const box = nameBox(id);
      return (
        at(id).x + 15 > coastX(at(id).y) ||
        box.left < 0 ||
        box.top < 0 ||
        box.right > MAP_SIZE.width ||
        box.bottom > MAP_SIZE.height
      );
    });
    expect(wrong.map((id) => NAMES[id])).toEqual([]);
  });

  it("draws no road through an area it does not reach", () => {
    const wrong = ROADS.flatMap((road) =>
      ids
        .filter((id) => id !== road[0] && id !== road[1])
        .filter((id) => distance(at(id), at(road[0]), at(road[1])) < 22)
        .map((id) => `${label(road)} through ${NAMES[id]}`),
    );
    expect(wrong).toEqual([]);
  });

  it("draws no two roads across each other", () => {
    const wrong = ROADS.flatMap((r, i) =>
      ROADS.slice(i + 1)
        .filter((s) => crosses(at(r[0]), at(r[1]), at(s[0]), at(s[1])))
        .map((s) => `${label(r)} × ${label(s)}`),
    );
    expect(wrong).toEqual([]);
  });

  it("puts no road or other area over a name", () => {
    const wrong = ids.flatMap((id) => [
      ...ROADS.filter((road) => cutsBox(at(road[0]), at(road[1]), nameBox(id))).map(
        (road) => `${label(road)} over ${NAMES[id]}`,
      ),
      ...ids
        .filter((other) => other !== id)
        .filter(
          (other) => overlap(nameBox(id), nameBox(other)) || overlap(nameBox(id), dot(at(other))),
        )
        .map((other) => `${NAMES[other]} over ${NAMES[id]}`),
    ]);
    expect(wrong).toEqual([]);
  });

  it("keeps each distance on its own road, clear of names, areas and other roads", () => {
    const wrong = ROADS.flatMap((road) => {
      const box = kmBox(road);
      const centre = mid(road[0], road[1]);
      return [
        ...ids
          .filter((id) => overlap(box, nameBox(id)) || overlap(box, dot(at(id))))
          .map((id) => NAMES[id]),
        ...ROADS.filter((other) => other !== road)
          .filter(
            (other) =>
              overlap(box, kmBox(other)) || distance(centre, at(other[0]), at(other[1])) < 10,
          )
          .map(label),
      ].map((what) => `${road[2]} on ${label(road)} meets ${what}`);
    });
    expect(wrong).toEqual([]);
  });
});
