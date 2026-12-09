type Side = "left" | "right" | "top" | "bottom";

/**
 * Where each area is, by place id: the exact point the road lengths in backend/Data/MapData.cs
 * were measured from on Google Maps (2026-12-09), and the side its name goes on so close
 * neighbours (the shop and El Dahar are 220 m apart) don't cover each other.
 */
export const PLACES_AT: Readonly<Record<number, { lat: number; lng: number; label: Side }>> = {
  0: { lat: 27.2534853, lng: 33.8142319, label: "left" }, // Shop: Salta3 Burger
  1: { lat: 27.2524, lng: 33.8145, label: "right" }, // El Dahar: El-Dahar Square
  2: { lat: 27.2268, lng: 33.838, label: "left" }, // Sakkala: Sakkala Square
  3: { lat: 27.1975358, lng: 33.8257337, label: "left" }, // El Kawther
  4: { lat: 27.190213, lng: 33.8324792, label: "right" }, // El Mamsha: the Tourist Promenade
  5: { lat: 27.3217125, lng: 33.6743906, label: "left" }, // Hurghada University: South Valley University
  6: { lat: 27.180284, lng: 33.8075982, label: "left" }, // Airport
  7: { lat: 27.3212, lng: 33.6996, label: "right" }, // El Ahyaa: Al Ahyaa Paradise
  8: { lat: 27.402484, lng: 33.6511438, label: "top" }, // El Gouna
  9: { lat: 27.1581561, lng: 33.819434, label: "right" }, // Mubarak 6
  10: { lat: 27.2258669, lng: 33.8410361, label: "right" }, // Marina: Hurghada Marina
  11: { lat: 27.0955375, lng: 33.8219067, label: "left" }, // Senzo Mall
  12: { lat: 27.0491009, lng: 33.8892052, label: "right" }, // Sahl Hasheesh
  13: { lat: 26.9886114, lng: 33.8996425, label: "right" }, // Makadi: Makadi Bay
  14: { lat: 27.2635, lng: 33.8043, label: "top" }, // El Helal: Helal Supermarket
};

/** One key per road, the same whichever way it is walked. */
export const roadKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** The roads a route walks, from its list of areas: [0, 1, 2] walks 0-1 then 1-2. */
export function routeRoads(places: number[]) {
  return places.slice(1).map((place, i) => roadKey(places[i]!, place));
}
