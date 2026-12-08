import { MAP_SIZE, PLACE_POSITIONS, SEA_PATH, roadKey } from "@/lib/map-layout";
import type { Place, Road } from "@/lib/types";
import { cn } from "@/lib/utils";

export type MapStop = { placeId: number; number: number; done: boolean };

/**
 * Our map of Hurghada as plain SVG. Highlighted roads are drawn thick in the primary colour; stops
 * carry their number, done ones grey; the shop is amber.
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
  const lit = new Set(highlight);
  const stopAt = new Map(stops.map((stop) => [stop.placeId, stop]));

  return (
    <svg
      viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Map of the delivery areas of Hurghada"
    >
      <path d={SEA_PATH} className="fill-sky-100" />
      <text
        x={497}
        y={400}
        transform="rotate(90 497 400)"
        textAnchor="middle"
        className="fill-sky-600 text-[13px] font-medium tracking-[0.3em]"
      >
        RED SEA
      </text>

      {roads.map((road) => {
        const a = PLACE_POSITIONS[road.from];
        const b = PLACE_POSITIONS[road.to];
        if (!a || !b) return null;
        const on = lit.has(roadKey(road.from, road.to));
        return (
          <g key={roadKey(road.from, road.to)}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={on ? "stroke-primary" : "stroke-slate-300"}
              strokeWidth={on ? 6 : 2.5}
              strokeLinecap="round"
            />
            <text
              x={(a.x + b.x) / 2}
              y={(a.y + b.y) / 2}
              dy={4}
              textAnchor="middle"
              paintOrder="stroke"
              className={cn(
                "stroke-white text-[11px] [stroke-width:4px]",
                on ? "fill-primary font-semibold" : "fill-slate-500",
              )}
            >
              {road.km}
            </text>
          </g>
        );
      })}

      {places.map((place) => {
        const at = PLACE_POSITIONS[place.id];
        if (!at) return null;
        const stop = stopAt.get(place.id);
        const shop = place.id === 0;
        const big = shop || stop !== undefined;
        return (
          <g key={place.id}>
            <circle
              cx={at.x}
              cy={at.y}
              r={big ? 15 : 9}
              strokeWidth={big ? 0 : 2}
              className={cn(
                "stroke-slate-600",
                shop
                  ? "fill-amber-500"
                  : stop
                    ? stop.done
                      ? "fill-slate-400"
                      : "fill-primary"
                    : "fill-white",
              )}
            />
            {stop && (
              <text
                x={at.x}
                y={at.y}
                dy={5}
                textAnchor="middle"
                className="fill-white text-[13px] font-bold"
              >
                {stop.number}
              </text>
            )}
            <text
              x={at.x}
              y={at.y + 30}
              textAnchor="middle"
              paintOrder="stroke"
              className={cn(
                "stroke-white text-[13px] [stroke-width:4px]",
                shop ? "fill-amber-700 font-semibold" : "fill-slate-700",
              )}
            >
              {place.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
