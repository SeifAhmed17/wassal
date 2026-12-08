import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { CityMap } from "@/components/app/city-map";
import { PageHeader, Panel, SkeletonRows } from "@/components/app/common";
import { PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Label } from "@/components/ui/label";
import { errorMessage, get } from "@/lib/api";
import { roadKeys, routeRoads } from "@/lib/map-layout";
import { useMapData } from "@/lib/queries";
import type { MapView, NetworkView, RouteView } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "graph" | "route" | "network";

const TABS: [Tab, string][] = [
  ["graph", "Map"],
  ["route", "Shortest route"],
  ["network", "Cheapest network"],
];

export function MapPage() {
  const map = useMapData();
  const [tab, setTab] = useState<Tab>("graph");

  return (
    <>
      <PageHeader
        title="Map"
        description="Hurghada as a graph: the areas are its vertices and the roads its edges, weighted in km."
      />
      <div
        role="tablist"
        aria-label="Map views"
        className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1"
      >
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition",
              tab === id
                ? "bg-primary text-primary-foreground"
                : "text-fg-secondary hover:bg-slate-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <Loading query={map}>
        {(data) =>
          tab === "graph" ? (
            <GraphTab map={data} />
          ) : tab === "route" ? (
            <RouteTab map={data} />
          ) : (
            <NetworkTab map={data} />
          )
        }
      </Loading>
    </>
  );
}

function TwoColumns({ side, map }: { side: ReactNode; map: ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <div className="space-y-6">{side}</div>
      <Panel className="p-3">{map}</Panel>
    </div>
  );
}

function GraphTab({ map }: { map: MapView }) {
  const facts: [string, string][] = [
    ["Order (areas)", String(map.order)],
    ["Size (roads)", String(map.size)],
    ["Most roads possible", String(map.maxEdges)],
    ["Density", map.density.toFixed(3)],
  ];
  return (
    <TwoColumns
      side={
        <Panel className="p-6">
          <dl className="grid grid-cols-2 gap-5">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-3xl font-semibold tnum">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm leading-6 text-fg-secondary">
            Density is the size divided by the most roads possible, n(n − 1) / 2. This map is{" "}
            <strong>{map.densityKind.toLowerCase()}</strong>.
          </p>
        </Panel>
      }
      map={<CityMap places={map.places} roads={map.roads} />}
    />
  );
}

function RouteTab({ map }: { map: MapView }) {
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
    <TwoColumns
      side={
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
              <p className="mt-3 text-xs text-muted-foreground">Found with Dijkstra's algorithm.</p>
            </div>
          ) : (
            <SkeletonRows rows={2} className="p-0" />
          )}
        </Panel>
      }
      map={
        <CityMap
          places={map.places}
          roads={map.roads}
          highlight={shown ? routeRoads(shown.places) : []}
        />
      }
    />
  );
}

function NetworkTab({ map }: { map: MapView }) {
  const network = useQuery({
    queryKey: ["network"],
    queryFn: () => get<NetworkView>("/map/network"),
    staleTime: Infinity,
    refetchInterval: false,
  });
  const [shown, setShown] = useState<"prim" | "kruskal">("prim");

  return (
    <Loading query={network}>
      {(data) => (
        <TwoColumns
          side={
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {(["prim", "kruskal"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={shown === key}
                    onClick={() => setShown(key)}
                    className={cn(
                      "rounded-2xl border bg-white p-5 text-left shadow-sm transition",
                      shown === key
                        ? "border-primary ring-4 ring-primary/10"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <p className="text-sm text-muted-foreground">
                      {key === "prim" ? "Prim, from the shop" : "Kruskal"}
                    </p>
                    <p className="mt-1 text-3xl font-semibold tnum">{data[key].totalKm} km</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {data[key].roads.length} roads
                    </p>
                  </button>
                ))}
              </div>
              <p className="text-sm leading-6 text-fg-secondary">
                Both find a minimum spanning tree: the shortest set of roads that still joins every
                area. The totals always match; the roads can differ when two roads are equally long.
              </p>
            </>
          }
          map={
            <CityMap
              places={map.places}
              roads={map.roads}
              highlight={roadKeys(data[shown].roads)}
            />
          }
        />
      )}
    </Loading>
  );
}
