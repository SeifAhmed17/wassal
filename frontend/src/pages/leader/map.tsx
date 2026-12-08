import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FiExternalLink, FiMapPin, FiNavigation } from "react-icons/fi";
import { CityMap } from "@/components/app/city-map";
import { PageHeader, Panel, SkeletonRows } from "@/components/app/common";
import { PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { errorMessage, get } from "@/lib/api";
import { MAP_CENTER, OPEN_STREET_MAP_URL, routeRoads } from "@/lib/map-layout";
import { useMapData } from "@/lib/queries";
import type { MapView, RouteView } from "@/lib/types";

export function MapPage() {
  const map = useMapData();
  return (
    <>
      <PageHeader
        title="Hurghada delivery map"
        description="Explore the city on OpenStreetMap and estimate the shortest distance between delivery areas."
      />
      <Loading query={map}>{(data) => <Distance map={data} />}</Loading>
    </>
  );
}

/** The shortest route between service areas, highlighted on the Hurghada area map. */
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
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
      <Panel className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-tint text-primary">
            <FiNavigation className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold">Distance planner</h2>
            <p className="text-xs text-muted-foreground">Find a route between two areas</p>
          </div>
        </div>
        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="route-from">Starting area</Label>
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
            <Label htmlFor="route-to">Destination</Label>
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
        <div className="mt-6 rounded-2xl bg-muted p-4">
          {from === to ? (
            <p className="text-sm text-muted-foreground">
              Choose two different areas to see the distance.
            </p>
          ) : route.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage(route.error)}
            </p>
          ) : shown ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Shortest distance
              </p>
              <p className="mt-1 text-4xl font-semibold tracking-tight text-primary tnum">
                {shown.distanceKm} <span className="text-xl">km</span>
              </p>
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Areas along the route
                </p>
                <p className="mt-2 text-sm leading-6 text-fg-secondary">
                  {shown.places.map(name).join(" → ")}
                </p>
              </div>
            </>
          ) : (
            <SkeletonRows rows={2} className="p-0" />
          )}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          Distances follow Wassal’s delivery-area road network.
        </p>
      </Panel>

      <Panel className="overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-tint text-primary">
              <FiMapPin className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-semibold">Hurghada delivery areas</h2>
              <p className="text-xs text-muted-foreground">Red Sea Governorate, Egypt</p>
            </div>
          </div>
          <a
            href={OPEN_STREET_MAP_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            OpenStreetMap
            <FiExternalLink aria-hidden />
          </a>
        </div>
        <CityMap
          places={map.places}
          roads={map.roads}
          highlight={shown ? routeRoads(shown.places) : []}
          className="mt-4 max-w-[500px]"
        />
        <p className="border-t border-border pt-3 text-center text-xs text-muted-foreground">
          Map center: {MAP_CENTER.latitude}, {MAP_CENTER.longitude} · zoom {MAP_CENTER.zoom}
        </p>
      </Panel>
    </div>
  );
}
