import {
  FONT,
  MAP_CENTER,
  MAP_SIZE,
  PLACE_POSITIONS,
  SEA_PATH,
  labelAt,
  roadKey,
} from "@/lib/map-layout";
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
      className={cn("mx-auto h-auto w-full max-w-md", className)}
      role="img"
      aria-label={`Map of Hurghada delivery areas centered near ${MAP_CENTER.latitude}, ${MAP_CENTER.longitude}`}
    >
      <path d={SEA_PATH} className="fill-teal-tint" />
      <text
        x={345}
        y={80}
        textAnchor="middle"
        fontSize={FONT.km}
        className="fill-primary font-medium tracking-[0.3em]"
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
              className={on ? "stroke-primary" : "stroke-border-strong"}
              strokeWidth={on ? 6 : 2.5}
              strokeLinecap="round"
            />
            <text
              x={(a.x + b.x) / 2}
              y={(a.y + b.y) / 2}
              dy="0.35em"
              textAnchor="middle"
              paintOrder="stroke"
              fontSize={FONT.km}
              className={cn(
                "stroke-card [stroke-width:4px]",
                on ? "fill-primary font-semibold" : "fill-muted-foreground",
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
        const label = labelAt(at);
        return (
          <g key={place.id}>
            <circle
              cx={at.x}
              cy={at.y}
              r={big ? 15 : 9}
              strokeWidth={big ? 0 : 2}
              className={cn(
                "stroke-fg-secondary",
                shop
                  ? "fill-accent"
                  : stop
                    ? stop.done
                      ? "fill-disabled"
                      : "fill-primary"
                    : "fill-card",
              )}
            />
            {stop && (
              <text
                x={at.x}
                y={at.y}
                dy={5}
                textAnchor="middle"
                className="fill-primary-foreground text-[13px] font-bold"
              >
                {stop.number}
              </text>
            )}
            <text
              x={label.x}
              y={label.y}
              textAnchor={label.anchor}
              paintOrder="stroke"
              fontSize={FONT.name}
              className={cn(
                "stroke-card [stroke-width:4px]",
                shop ? "fill-primary font-semibold" : "fill-fg-secondary",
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
