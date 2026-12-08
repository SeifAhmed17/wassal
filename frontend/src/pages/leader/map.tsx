import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CityMap } from "@/components/app/city-map";
import { PageHeader, Panel, SkeletonRows } from "@/components/app/common";
import { PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Label } from "@/components/ui/label";
import { errorMessage, get } from "@/lib/api";
import { routeRoads } from "@/lib/map-layout";
import { useMapData } from "@/lib/queries";
import type { MapView, RouteView } from "@/lib/types";

export function MapPage() {
  const map = useMapData();
  return (
    <>
      <PageHeader
        title="Map"
        description="The delivery areas and the roads between them. Pick two areas to see how far apart they are."
      />
      <Loading query={map}>{(data) => <Distance map={data} />}</Loading>
    </>
  );
}

/** The shortest way between two areas, in km, drawn on the map. */
function Distance({ map }: { map: MapView }) {
  const [from, setFrom] = useState("0");
  const [to, setTo] = useState("13");
  const route = useQuery({
    queryKey: ["route", from, to],
    queryFn: () => get<RouteView>("/map/route", { from, to }),
    enabled: from !== to,
    staleTime: Infinity,
    refetchInterval: false,
  });
  const name = (id: number) => map.places.find((p) => p.id === id)?.name ?? `Area ${id}`;
  const shown = from !== to ? route.data : undefined;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <Panel className="space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="route-from">From</Label>
            <select
              id="route-from"
              className={selectClass}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            >
              <PlaceOptions places={map.places} />
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="route-to">To</Label>
            <select
              id="route-to"
              className={selectClass}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            >
              <PlaceOptions places={map.places} />
            </select>
          </div>
        </div>
        {from === to ? (
          <p className="text-sm text-muted-foreground">Pick two different areas.</p>
        ) : route.isError ? (
          <p className="text-sm text-destructive">{errorMessage(route.error)}</p>
        ) : shown ? (
          <div>
            <p className="text-4xl font-semibold tnum">{shown.distanceKm} km</p>
            <p className="mt-2 text-sm leading-6 text-fg-secondary">
              {shown.places.map(name).join(" → ")}
            </p>
          </div>
        ) : (
          <SkeletonRows rows={2} className="p-0" />
        )}
      </Panel>
      <Panel className="p-3">
        <CityMap
          places={map.places}
          roads={map.roads}
          highlight={shown ? routeRoads(shown.places) : []}
        />
      </Panel>
    </div>
  );
}
