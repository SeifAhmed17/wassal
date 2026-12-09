import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { PLACES_AT, roadKey } from "@/lib/map-layout";
import type { Place, Road } from "@/lib/types";
import { cn } from "@/lib/utils";

export type MapStop = { placeId: number; number: number; done: boolean };

const ALL = Object.keys(PLACES_AT).map(Number);

/**
 * Our areas and roads on a real street map of Hurghada (OpenStreetMap), each area at its exact
 * point. Highlighted roads are thick in the primary colour; stops carry their number, done ones
 * grey; the shop is amber. The view fits the highlighted roads, or every area when none are.
 */
export function CityMap({
  places,
  roads,
  highlight = [],
  stops = [],
  className,
}: {
  places: Place[];
  roads: Road[];
  highlight?: string[] | undefined;
  stops?: MapStop[] | undefined;
  className?: string | undefined;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);

  useEffect(() => {
    const created = L.map(box.current!, { scrollWheelZoom: false, zoomSnap: 0.5 });
    created.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    setMap(created);
    return () => {
      created.remove();
    };
  }, []);

  const lit = highlight.join(" ");
  useEffect(() => {
    if (!map) return;
    const ids = lit ? lit.split(" ").flatMap((key) => key.split("-").map(Number)) : ALL;
    map.fitBounds(L.latLngBounds(ids.map((id) => PLACES_AT[id]!)), {
      padding: [56, 56],
      animate: false,
    });
  }, [map, lit]);

  useEffect(() => {
    if (!map) return;
    const on = new Set(highlight);
    const stopAt = new Map(stops.map((stop) => [stop.placeId, stop]));
    const layer = L.layerGroup().addTo(map);
    const lines: [L.Polyline, L.LatLngLiteral, L.LatLngLiteral][] = [];

    for (const road of roads) {
      const a = PLACES_AT[road.from];
      const b = PLACES_AT[road.to];
      if (!a || !b) continue;
      const lit = on.has(roadKey(road.from, road.to));
      const line = L.polyline([a, b], {
        className: lit ? "map-road map-road-on" : "map-road",
        weight: lit ? 6 : 3,
      })
        .bindTooltip(String(road.km), {
          permanent: true,
          direction: "center",
          className: lit ? "map-km map-km-on" : "map-km",
        })
        .addTo(layer);
      lines.push([line, a, b]);
    }

    for (const place of places) {
      const at = PLACES_AT[place.id];
      if (!at) continue;
      const stop = stopAt.get(place.id);
      const shop = place.id === 0;
      const gap = stop ? 16 : shop ? 12 : 9;
      const marker = stop
        ? L.marker(at, {
            icon: L.divIcon({
              className: cn("map-stop", stop.done && "map-stop-done"),
              html: String(stop.number),
              iconSize: [26, 26],
            }),
          })
        : L.circleMarker(at, {
            className: shop ? "map-place map-shop" : "map-place",
            radius: shop ? 9 : 6,
            weight: 2,
            fillOpacity: 1,
          });
      marker
        .bindTooltip(place.name, {
          permanent: true,
          direction: at.label,
          offset: {
            left: [-gap, 0] as L.PointTuple,
            right: [gap, 0] as L.PointTuple,
            top: [0, -gap] as L.PointTuple,
            bottom: [0, gap] as L.PointTuple,
          }[at.label],
          className: shop ? "map-name map-name-shop" : "map-name",
        })
        .addTo(layer);
    }

    // A road too short on screen for its length label hides the label until you zoom in.
    const roomy = () => {
      for (const [line, a, b] of lines) {
        const length = map.latLngToContainerPoint(a).distanceTo(map.latLngToContainerPoint(b));
        const label = line.getTooltip()?.getElement();
        if (label) label.style.display = length < 64 ? "none" : "";
      }
    };
    roomy();
    map.on("zoomend", roomy);

    return () => {
      map.off("zoomend", roomy);
      layer.remove();
    };
  }, [map, places, roads, highlight, stops]);

  return (
    <div
      ref={box}
      role="region"
      aria-label="Map of Hurghada delivery areas"
      className={cn("isolate h-[560px] w-full overflow-hidden rounded-xl", className)}
    />
  );
}
