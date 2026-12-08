# Wassal Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the console "Hurghada Delivery" into the Wassal API: an ASP.NET Core Web API on SQL Server with login, orders handed to riders, the rider's trip, and the leader's reports.

**Architecture:** One project in `backend/`. Controllers use `AppDbContext` directly; the order rules live on the `Order` entity, so `dotnet run -- --test` checks them without a database. The map is loaded once into a singleton `CityMap` that holds the course's `Graph` (Dijkstra, Prim, Kruskal); `TripPlanner` orders a rider's stops with Prim's spanning tree and a preorder walk.

**Tech Stack:** .NET 10, ASP.NET Core controllers, EF Core 10 SqlServer with migrations, ASP.NET Core Identity, JWT bearer, Microsoft.AspNetCore.OpenApi + Swashbuckle Swagger UI.

**Spec:** `docs/superpowers/specs/2026-12-07-web-app-design.md` (sections 1 to 5 and 8). The frontend, deploy and SRS are in `docs/superpowers/plans/2026-12-07-wassal-frontend.md`.

## Global Constraints

- Work in `D:\ds-project` on the git branch `wassal-web` (Task 0). Commit messages carry no `Co-Authored-By` or any other AI attribution line.
- Commands are for Git Bash, run from `D:\ds-project`, unless a step says otherwise.
- Target `net10.0`, `Nullable` and `ImplicitUsings` enabled, root namespace `Wassal`. Package versions exactly as in `backend/Wassal.csproj` (Task 1); they are the ones HHMS uses and are in the local NuGet cache.
- The API listens on `http://localhost:5250` (HHMS uses 5240). Every API path starts with `/api/v1`. JSON is camelCase; enums are written as strings.
- No secret is ever written in a project file: connection strings, `Jwt:Key` and `FirstLeader:*` live in .NET user secrets (locally) or in `deploy/api-settings.json` (online, never committed).
- Until Seif's MonsterASP database exists, development uses a local database `Wassal` on this machine's SQL Server: `Server=.;Database=Wassal;Trusted_Connection=True;TrustServerCertificate=True`. Switching later is one `dotnet user-secrets set`.
- Messages shown to users are English. Errors are ProblemDetails `{status, title, detail}` built from `AppError`.
- Times are stored in UTC. "A day" always means a day in Cairo time (`EgyptTime`).
- Never modify anything under `D:\HHMS`; read only. Never open `D:\HHMS\deploy\api-settings.json` or any `*.publishSettings` file.
- Test accounts used in the steps (`leader@wassal.test`, `rider1@wassal.test`, ...) exist only in the local `Wassal` database.

---

### Task 0: Branch

- [ ] **Step 1: Create the branch**

```bash
git checkout -b wassal-web
git status --short --branch
```

Expected: `## wassal-web`. Uncommitted changes to `PROGRESS.md`, the design file and the plans come along; commit them now:

```bash
git add PROGRESS.md docs
git commit -m "Wassal design and implementation plans"
```

---

### Task 1: Backend project, the graph moved in, self-test running

**Files:**
- Create: `backend/Wassal.csproj`, `backend/Properties/launchSettings.json`, `backend/Program.cs`, `backend/Graph.cs`, `backend/Data/MapData.cs`, `backend/SelfTest.cs`
- Delete: `Program.cs`, `AvlTree.cs`, `HashTable.cs`, `Sorting.cs`, `Database.cs`, `Models.cs`, `SelfTest.cs`, `Graph.cs`, `HurghadaDelivery.csproj`, `bin/`, `obj/` (all at the root)

**Interfaces:**
- Produces: `Wassal.Graph` (unchanged API: `Names`, `Order`, `Size`, `MaxEdges`, `Density`, `DensityKind`, `AddRoad(a,b,km)`, `Edges()`, `ShortestPaths(source)` → `(int[] dist, int[] prev)`, static `Reachable(int)`, static `Route(prev, target)`, `Prim(start)` whose edges go from the tree to the new place, `Kruskal()`); `Wassal.Edge(int From, int To, int Km)`; `Wassal.Data.MapData.Shop` (= 0), `MapData.Places` (string[15]), `MapData.Roads` (Edge[22]), `MapData.BuildGraph()`; `SelfTest.Run()` with private `Check(bool, string)`.

- [ ] **Step 1: Remove the console version**

The first commit on `main` keeps it.

```bash
git rm -q Program.cs AvlTree.cs HashTable.cs Sorting.cs Database.cs Models.cs SelfTest.cs Graph.cs HurghadaDelivery.csproj
rm -rf bin obj
ls
```

Expected: `PROGRESS.md  SRS.md  SRS.pdf  docs` (plus hidden files).

- [ ] **Step 2: Create `backend/Wassal.csproj`**

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <RootNamespace>Wassal</RootNamespace>
    <UserSecretsId>wassal-3f6c1e2a-8d4b-4c7e-9a51-2b7d0e6f9c13</UserSecretsId>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.Authentication.JwtBearer" Version="10.0.12" />
    <PackageReference Include="Microsoft.AspNetCore.Identity.EntityFrameworkCore" Version="10.0.12" />
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="10.0.12" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Design" Version="10.0.12">
      <PrivateAssets>all</PrivateAssets>
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
    </PackageReference>
    <PackageReference Include="Microsoft.EntityFrameworkCore.SqlServer" Version="10.0.12" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Tools" Version="10.0.12">
      <PrivateAssets>all</PrivateAssets>
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
    </PackageReference>
    <PackageReference Include="Swashbuckle.AspNetCore.SwaggerUI" Version="11.0.1" />
    <PackageReference Include="System.Security.Cryptography.Pkcs" Version="10.0.15" />
  </ItemGroup>

</Project>
```

- [ ] **Step 3: Create `backend/Properties/launchSettings.json`**

```json
{
  "$schema": "https://json.schemastore.org/launchsettings.json",
  "profiles": {
    "http": {
      "commandName": "Project",
      "dotnetRunMessages": true,
      "launchBrowser": false,
      "applicationUrl": "http://localhost:5250",
      "environmentVariables": {
        "ASPNETCORE_ENVIRONMENT": "Development"
      }
    }
  }
}
```

- [ ] **Step 4: Create `backend/Graph.cs`**

The console `Graph.cs` with three changes: the namespace, the `Edge` record moved in from `Models.cs`, and Kruskal sorting with `List.Sort` (Seif removed our sorting algorithms).

```csharp
namespace Wassal;

/// <summary>A road between two places, with its length in km.</summary>
public record Edge(int From, int To, int Km);

/// <summary>
/// The map: an undirected weighted graph stored as an adjacency matrix.
/// km[a, b] is the road length between place a and place b, 0 means "no road".
/// Lectures 4 (MST, Dijkstra) and 6 (density).
/// </summary>
public class Graph
{
    private const int Infinity = int.MaxValue;
    private readonly int[,] km;

    public string[] Names { get; }

    public Graph(string[] names)
    {
        Names = names;
        km = new int[names.Length, names.Length];
    }

    /// <summary>Order = number of vertices |V|.</summary>
    public int Order => Names.Length;

    /// <summary>Size = number of edges |E|.</summary>
    public int Size { get; private set; }

    /// <summary>Most edges an undirected graph with this many vertices can have: V(V-1)/2.</summary>
    public int MaxEdges => Order * (Order - 1) / 2;

    /// <summary>Density D = |E| / MaxEdges = 2E / (V(V-1)). Always between 0 and 1.</summary>
    public double Density => MaxEdges == 0 ? 0 : (double)Size / MaxEdges;

    /// <summary>Sparse when D is below 1/2, dense when above, neither at exactly 1/2 (lecture 6).</summary>
    public string DensityKind => Density < 0.5 ? "sparse" : Density > 0.5 ? "dense" : "neither";

    public void AddRoad(int a, int b, int distance)
    {
        if (km[a, b] == 0) Size++;
        km[a, b] = distance;
        km[b, a] = distance;
    }

    public List<Edge> Edges()
    {
        var edges = new List<Edge>();
        for (int a = 0; a < Order; a++)
            for (int b = a + 1; b < Order; b++)
                if (km[a, b] != 0) edges.Add(new Edge(a, b, km[a, b]));
        return edges;
    }

    /// <summary>
    /// Dijkstra, the table method from lecture 4: every round, select the closest place
    /// that is not finished yet, then try to improve its neighbours through it.
    /// dist[i] is the shortest distance from source to i, prev[i] is the place before i on that route.
    /// </summary>
    public (int[] dist, int[] prev) ShortestPaths(int source)
    {
        var dist = new int[Order];
        var prev = new int[Order];
        var finished = new bool[Order];
        Array.Fill(dist, Infinity);
        Array.Fill(prev, -1);
        dist[source] = 0;

        for (int round = 0; round < Order; round++)
        {
            int selected = -1;
            for (int i = 0; i < Order; i++)
                if (!finished[i] && dist[i] != Infinity && (selected == -1 || dist[i] < dist[selected]))
                    selected = i;
            if (selected == -1) break; // the rest cannot be reached

            finished[selected] = true;
            for (int next = 0; next < Order; next++)
            {
                if (km[selected, next] == 0 || finished[next]) continue;
                int throughSelected = dist[selected] + km[selected, next];
                if (throughSelected < dist[next])
                {
                    dist[next] = throughSelected;
                    prev[next] = selected;
                }
            }
        }
        return (dist, prev);
    }

    public static bool Reachable(int distance) => distance != Infinity;

    /// <summary>Walks prev[] backwards from the target to rebuild the route, source first.</summary>
    public static List<int> Route(int[] prev, int target)
    {
        var route = new List<int>();
        for (int at = target; at != -1; at = prev[at]) route.Add(at);
        route.Reverse();
        return route;
    }

    /// <summary>
    /// Prim: start from one place, and keep adding the cheapest road that leaves
    /// the tree built so far. Each edge goes From a place in the tree To the new place.
    /// </summary>
    public List<Edge> Prim(int start)
    {
        var tree = new List<Edge>();
        var inTree = new bool[Order];
        inTree[start] = true;

        // ponytail: scans the whole matrix for every edge added, O(V^3). Fine for a
        // city of 15 places; keep a "cheapest road to each place" array if it grows.
        while (tree.Count < Order - 1)
        {
            Edge? cheapest = null;
            for (int a = 0; a < Order; a++)
            {
                if (!inTree[a]) continue;
                for (int b = 0; b < Order; b++)
                    if (!inTree[b] && km[a, b] != 0 && (cheapest == null || km[a, b] < cheapest.Km))
                        cheapest = new Edge(a, b, km[a, b]);
            }
            if (cheapest == null) break; // the map is not connected
            inTree[cheapest.To] = true;
            tree.Add(cheapest);
        }
        return tree;
    }

    /// <summary>
    /// Kruskal: sort all roads from cheapest to most expensive, and take each one
    /// unless it would close a cycle.
    /// </summary>
    public List<Edge> Kruskal()
    {
        List<Edge> sorted = Edges();
        sorted.Sort((x, y) => x.Km.CompareTo(y.Km));

        // group[i] says which group place i belongs to. Two places in the same group
        // are already connected, so a road between them would make a cycle.
        var group = new int[Order];
        for (int i = 0; i < Order; i++) group[i] = i;
        int GroupOf(int place)
        {
            while (group[place] != place) place = group[place];
            return place;
        }

        var tree = new List<Edge>();
        foreach (Edge edge in sorted)
        {
            int a = GroupOf(edge.From), b = GroupOf(edge.To);
            if (a == b) continue;
            group[a] = b;
            tree.Add(edge);
        }
        return tree;
    }
}
```

- [ ] **Step 5: Create `backend/Data/MapData.cs`**

```csharp
namespace Wassal.Data;

/// <summary>
/// The city map: 15 areas and 22 roads. The distances are rough made-up numbers,
/// not measured from a real map. Place 0 is the shop: every delivery starts there.
/// Used by the database seeder and by the self-test.
/// </summary>
public static class MapData
{
    public const int Shop = 0;

    public static readonly string[] Places =
    {
        "Shop", "El Dahar", "Sakkala", "El Kawther", "El Mamsha",
        "Hurghada University", "Airport", "El Ahyaa", "El Gouna", "Mubarak 6",
        "Marina", "Senzo Mall", "Sahl Hasheesh", "Makadi", "El Helal",
    };

    public static readonly Edge[] Roads = Build(new (string from, string to, int km)[]
    {
        ("Shop", "El Dahar", 3), ("Shop", "El Helal", 4), ("Shop", "El Ahyaa", 8),
        ("El Dahar", "Sakkala", 4), ("El Dahar", "El Helal", 2), ("El Dahar", "El Ahyaa", 9),
        ("El Ahyaa", "El Gouna", 14), ("El Helal", "Sakkala", 3), ("Sakkala", "Marina", 1),
        ("Sakkala", "El Kawther", 4), ("Marina", "El Kawther", 5), ("El Kawther", "El Mamsha", 3),
        ("El Kawther", "Airport", 4), ("El Kawther", "Mubarak 6", 3), ("Mubarak 6", "Airport", 5),
        ("Mubarak 6", "Hurghada University", 4), ("Hurghada University", "Airport", 6),
        ("El Mamsha", "Senzo Mall", 6), ("Airport", "Senzo Mall", 7),
        ("Hurghada University", "Senzo Mall", 8), ("Senzo Mall", "Sahl Hasheesh", 9),
        ("Sahl Hasheesh", "Makadi", 12),
    });

    public static Graph BuildGraph()
    {
        var graph = new Graph(Places);
        foreach (Edge road in Roads) graph.AddRoad(road.From, road.To, road.Km);
        return graph;
    }

    private static Edge[] Build((string from, string to, int km)[] roads) =>
        roads.Select(r => new Edge(Array.IndexOf(Places, r.from), Array.IndexOf(Places, r.to), r.km)).ToArray();
}
```

- [ ] **Step 6: Create `backend/SelfTest.cs`**

```csharp
using Wassal.Data;

namespace Wassal;

/// <summary>Run with: dotnet run --project backend -- --test. Stops at the first check that fails.</summary>
public static class SelfTest
{
    public static void Run()
    {
        TestGraph();
        TestSeededMap();
        Console.WriteLine("All checks passed.");
    }

    private static void Check(bool ok, string what)
    {
        if (!ok) throw new Exception("FAILED: " + what);
        Console.WriteLine("ok  " + what);
    }

    private static void TestGraph()
    {
        // A small map worked out by hand: A=0, B=1, C=2, D=3.
        var g = new Graph(new[] { "A", "B", "C", "D" });
        g.AddRoad(0, 1, 4);
        g.AddRoad(0, 2, 1);
        g.AddRoad(2, 1, 2);
        g.AddRoad(1, 3, 5);
        g.AddRoad(2, 3, 8);

        var (dist, prev) = g.ShortestPaths(0);
        Check(dist.SequenceEqual(new[] { 0, 3, 1, 8 }), "Dijkstra distances from A are 0, 3, 1, 8");
        Check(Graph.Route(prev, 3).SequenceEqual(new[] { 0, 2, 1, 3 }), "Dijkstra route A to D goes A, C, B, D");
        Check(g.Prim(0).Sum(e => e.Km) == 8 && g.Prim(0).Count == 3, "Prim finds the 8 km spanning tree");
        Check(g.Kruskal().Sum(e => e.Km) == 8 && g.Kruskal().Count == 3, "Kruskal finds the 8 km spanning tree");

        // The example from lecture 6: a star with 5 vertices and 4 edges.
        var star = new Graph(new[] { "1", "2", "3", "4", "5" });
        for (int i = 1; i < 5; i++) star.AddRoad(0, i, 1);
        Check(star.Order == 5 && star.Size == 4 && star.MaxEdges == 10, "lecture 6 example: order 5, size 4, max edges 10");
        Check(Math.Abs(star.Density - 0.4) < 1e-9 && star.DensityKind == "sparse", "lecture 6 example: density 2/5, sparse");

        var island = new Graph(new[] { "A", "B", "C" });
        island.AddRoad(0, 1, 1);
        Check(!Graph.Reachable(island.ShortestPaths(0).dist[2]), "a place with no roads is reported as unreachable");
    }

    private static void TestSeededMap()
    {
        Graph map = MapData.BuildGraph();
        Check(map.Order == 15 && map.Size == 22 && Math.Round(map.Density, 2) == 0.21 && map.DensityKind == "sparse",
            "seeded map: 15 areas, 22 roads, density 0.21, sparse");

        int[] fromShop = map.ShortestPaths(MapData.Shop).dist;
        Check(fromShop.All(Graph.Reachable) && fromShop[13] == 41,
            "seeded map: the shop reaches every area, Makadi is 41 km away");

        List<Edge> prim = map.Prim(MapData.Shop), kruskal = map.Kruskal();
        Check(prim.Count == 14 && kruskal.Count == 14 && prim.Sum(e => e.Km) == 76 && kruskal.Sum(e => e.Km) == 76,
            "seeded map: Prim and Kruskal both give 14 roads and 76 km");
    }
}
```

- [ ] **Step 7: Create `backend/Program.cs` (first version)**

Task 4 replaces it with the real startup.

```csharp
using Wassal;

if (args.Contains("--test"))
{
    SelfTest.Run();
    return;
}

var app = WebApplication.CreateBuilder(args).Build();
app.MapGet("/", () => "Wassal");
app.Run();
```

- [ ] **Step 8: Run the self-test**

Run: `dotnet run --project backend -- --test`

Expected (after the build lines):

```
ok  Dijkstra distances from A are 0, 3, 1, 8
ok  Dijkstra route A to D goes A, C, B, D
ok  Prim finds the 8 km spanning tree
ok  Kruskal finds the 8 km spanning tree
ok  lecture 6 example: order 5, size 4, max edges 10
ok  lecture 6 example: density 2/5, sparse
ok  a place with no roads is reported as unreachable
ok  seeded map: 15 areas, 22 roads, density 0.21, sparse
ok  seeded map: the shop reaches every area, Makadi is 41 km away
ok  seeded map: Prim and Kruskal both give 14 roads and 76 km
All checks passed.
```

Also run `dotnet build backend` and confirm `0 Warning(s)` and `0 Error(s)`.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Move the graph into the Wassal backend project; drop the console version"
```

---

### Task 2: The rider's trip planner

**Files:**
- Create: `backend/TripPlanner.cs`
- Modify: `backend/SelfTest.cs`

**Interfaces:**
- Consumes: `Graph`, `Edge`, `MapData` (Task 1).
- Produces: `record TripLeg(int From, int To, List<int> Places, int Km)`; `record TripPlan(List<int> Stops, List<TripLeg> Legs, int TotalKm, List<Edge> Tree)`; `TripPlanner.Plan(Graph map, int shop, IEnumerable<int> places)` → `TripPlan` (stops exclude the shop; repeats count once); `TripPlanner.Legs(Graph map, int shop, IReadOnlyList<int> stops)` → `List<TripLeg>` (empty when there are no stops).

- [ ] **Step 1: Write the failing tests**

In `backend/SelfTest.cs`, change `Run()` to:

```csharp
    public static void Run()
    {
        TestGraph();
        TestSeededMap();
        TestTripByHand();
        TestTripAgainstBruteForce();
        Console.WriteLine("All checks passed.");
    }
```

and add these methods inside the class:

```csharp
    private static void TestTripByHand()
    {
        // S=0, A=1, B=2, C=3. Roads S-A 2, A-B 2, B-C 3, S-C 5.
        // Prim from S takes S-A 2, A-B 2, B-C 3; the preorder walk is S, A, B, C.
        var g = new Graph(new[] { "S", "A", "B", "C" });
        g.AddRoad(0, 1, 2);
        g.AddRoad(1, 2, 2);
        g.AddRoad(2, 3, 3);
        g.AddRoad(0, 3, 5);

        TripPlan trip = TripPlanner.Plan(g, 0, new[] { 3, 1, 2, 1 });
        Check(trip.Stops.SequenceEqual(new[] { 1, 2, 3 }), "trip by hand: stops A, B, C (repeats count once)");
        Check(trip.TotalKm == 12 && trip.Legs.Count == 4, "trip by hand: 4 legs, 12 km");
        Check(trip.Legs[^1].Places.SequenceEqual(new[] { 3, 0 }), "trip by hand: the way back is C, S");
        Check(trip.Tree.Sum(e => e.Km) == 7, "trip by hand: the spanning tree of the stops is 7 km");
        Check(TripPlanner.Plan(g, 0, new[] { 0 }).Legs.Count == 0, "a trip to the shop's own area has no legs");
    }

    private static void TestTripAgainstBruteForce()
    {
        Graph map = MapData.BuildGraph();
        int[][] distance = Enumerable.Range(0, map.Order).Select(p => map.ShortestPaths(p).dist).ToArray();
        var random = new Random(7);
        bool ok = true;

        for (int round = 0; round < 30; round++)
        {
            int count = random.Next(2, 7);
            List<int> places = Enumerable.Range(1, map.Order - 1).OrderBy(_ => random.Next()).Take(count).ToList();
            TripPlan trip = TripPlanner.Plan(map, MapData.Shop, places);
            int best = BestRoundTrip(distance, MapData.Shop, places);

            ok &= trip.Stops.OrderBy(p => p).SequenceEqual(places.OrderBy(p => p));
            ok &= trip.TotalKm >= best && trip.TotalKm <= 2 * best;
            ok &= LegsConnect(trip, MapData.Shop);
        }
        Check(ok, "trip on 30 random sets of 2 to 6 areas: every stop once, legs connect, between the best and twice the best");
    }

    /// <summary>Tries every order of the stops: the shortest possible round trip from the shop.</summary>
    private static int BestRoundTrip(int[][] distance, int shop, List<int> places)
    {
        int best = int.MaxValue;
        foreach (List<int> order in Permutations(places))
        {
            int km = 0, at = shop;
            foreach (int place in order)
            {
                km += distance[at][place];
                at = place;
            }
            best = Math.Min(best, km + distance[at][shop]);
        }
        return best;
    }

    private static IEnumerable<List<int>> Permutations(List<int> items)
    {
        if (items.Count == 0)
        {
            yield return new List<int>();
            yield break;
        }
        foreach (int first in items)
            foreach (List<int> rest in Permutations(items.Where(x => x != first).ToList()))
            {
                rest.Insert(0, first);
                yield return rest;
            }
    }

    private static bool LegsConnect(TripPlan trip, int shop)
    {
        List<TripLeg> legs = trip.Legs;
        bool ok = legs.Count == trip.Stops.Count + 1 && legs[0].From == shop && legs[^1].To == shop;
        for (int i = 0; i < legs.Count; i++)
        {
            ok &= legs[i].Places[0] == legs[i].From && legs[i].Places[^1] == legs[i].To;
            if (i + 1 < legs.Count) ok &= legs[i].To == legs[i + 1].From;
        }
        return ok && legs.Sum(l => l.Km) == trip.TotalKm;
    }
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `dotnet run --project backend -- --test`

Expected: the build fails with `error CS0246: The type or namespace name 'TripPlan' could not be found`.

- [ ] **Step 3: Create `backend/TripPlanner.cs`**

```csharp
namespace Wassal;

/// <summary>One leg of a trip: the shortest road from one stop to the next.</summary>
public record TripLeg(int From, int To, List<int> Places, int Km);

/// <summary>
/// A planned trip. Stops are the areas in delivery order, without the shop.
/// Legs go shop, first stop, ..., last stop, shop. Tree is the spanning tree that gave the order.
/// </summary>
public record TripPlan(List<int> Stops, List<TripLeg> Legs, int TotalKm, List<Edge> Tree);

/// <summary>
/// The rider's trip (design section 5): Dijkstra from every stop, Prim's spanning tree
/// on the stops, then a preorder walk of that tree. Never longer than twice the best
/// round trip, because the walk uses each tree edge at most twice and shortest-path
/// distances obey the triangle inequality.
/// </summary>
public static class TripPlanner
{
    public static TripPlan Plan(Graph map, int shop, IEnumerable<int> places)
    {
        // 1. The points: the shop first, then each area once.
        var points = new List<int> { shop };
        points.AddRange(places.Distinct().Where(p => p != shop));

        // 2. Dijkstra from every point gives the distance between every pair.
        int[][] dist = points.Select(p => map.ShortestPaths(p).dist).ToArray();

        // 3. A small complete graph on the points, then Prim from the shop (point 0).
        var small = new Graph(points.Select(p => map.Names[p]).ToArray());
        for (int a = 0; a < points.Count; a++)
            for (int b = a + 1; b < points.Count; b++)
            {
                int km = dist[a][points[b]];
                if (!Graph.Reachable(km))
                    throw new InvalidOperationException($"No road from {map.Names[points[a]]} to {map.Names[points[b]]}.");
                small.AddRoad(a, b, km);
            }
        List<Edge> tree = small.Prim(0);

        // 4. Preorder walk: a point, then its children in the order Prim added them.
        var children = points.Select(_ => new List<int>()).ToList();
        foreach (Edge edge in tree) children[edge.From].Add(edge.To);
        var order = new List<int>();
        void Visit(int point)
        {
            order.Add(point);
            foreach (int child in children[point]) Visit(child);
        }
        Visit(0);

        List<int> stops = order.Skip(1).Select(i => points[i]).ToList();
        List<TripLeg> legs = Legs(map, shop, stops);
        return new TripPlan(stops, legs, legs.Sum(l => l.Km),
            tree.Select(e => new Edge(points[e.From], points[e.To], e.Km)).ToList());
    }

    /// <summary>The legs of a trip whose stop order is already known: the shop, the stops, back to the shop.</summary>
    public static List<TripLeg> Legs(Graph map, int shop, IReadOnlyList<int> stops)
    {
        var legs = new List<TripLeg>();
        if (stops.Count == 0) return legs;

        var path = new List<int> { shop };
        path.AddRange(stops);
        path.Add(shop);
        for (int i = 0; i + 1 < path.Count; i++)
        {
            var (dist, prev) = map.ShortestPaths(path[i]);
            legs.Add(new TripLeg(path[i], path[i + 1], Graph.Route(prev, path[i + 1]), dist[path[i + 1]]));
        }
        return legs;
    }
}
```

- [ ] **Step 4: Run the tests to see them pass**

Run: `dotnet run --project backend -- --test`

Expected: the 10 checks of Task 1, then

```
ok  trip by hand: stops A, B, C (repeats count once)
ok  trip by hand: 4 legs, 12 km
ok  trip by hand: the way back is C, S
ok  trip by hand: the spanning tree of the stops is 7 km
ok  a trip to the shop's own area has no legs
ok  trip on 30 random sets of 2 to 6 areas: every stop once, legs connect, between the best and twice the best
All checks passed.
```

- [ ] **Step 5: Commit**

```bash
git add backend
git commit -m "Trip planner: Dijkstra, Prim's spanning tree and a preorder walk, checked against brute force"
```

---

### Task 3: Order rules, the fee, Cairo days and input limits

**Files:**
- Create: `backend/AppError.cs`, `backend/Input.cs`, `backend/EgyptTime.cs`, `backend/CityMap.cs`, `backend/Data/Entities.cs`
- Modify: `backend/SelfTest.cs`

**Interfaces:**
- Consumes: `Graph`, `MapData` (Task 1).
- Produces:
  - `AppError(int status, string title, string detail)` with `Status`, `Title`, `Message` (= detail) and `AppError.BadRequest/Unauthorized/Forbidden/NotFound/Conflict(string detail)`; `IdentityResult.ThrowIfFailed()`; `AppErrorHandler : IExceptionHandler` (also maps `DbUpdateConcurrencyException` and SQL unique violations to 409).
  - `Input.Text(value, field, min, max)`, `Input.Number(value, field, min, max)`, `Input.CleanPhone(value)` ("" when not digits), `Input.Phone(value)`, `Input.Email(value)`, `Input.Day(value, fallback)`.
  - `EgyptTime.Zone`, `EgyptTime.DayOf(DateTime utc)` → `DateOnly`, `EgyptTime.Today()` → `DateOnly`, `EgyptTime.UtcRange(DateOnly day)` → `(DateTime From, DateTime To)` (To exclusive).
  - `CityMap(Graph graph, int baseFee, int feePerKm)` with `Graph`, `IsPlace(id)`, `RequirePlace(id)` → id, `NameOf(id)`, `Quote(placeId)` → `(int DistanceKm, int DeliveryFee)`.
  - Entities in `Wassal.Data`: `Roles.Leader/Rider/All`, `AppUser : IdentityUser<Guid>` (`FullName`, `MustChangePassword`), `Place`, `Road`, `Customer`, `Trip`, `RefreshToken`, `OrderStatus { New, WithRider, Delivered, Cancelled }`, `Order` with `Status`, `Total`, `Assign(Guid)`, `Cancel(DateTime)`, `Deliver(int, DateTime)`, `SendBack(string)`, `Undeliver()`, `FixAmount(int)`, `Edit(int placeId, int distanceKm, string address, string description, int price, int deliveryFee, bool prepaid)`, `CheckDeletable()`, `LeaveTrip()`.

- [ ] **Step 1: Write the failing tests**

In `backend/SelfTest.cs`, change `Run()` to:

```csharp
    public static void Run()
    {
        TestGraph();
        TestSeededMap();
        TestTripByHand();
        TestTripAgainstBruteForce();
        TestFee();
        TestOrderRules();
        TestEgyptTime();
        TestInput();
        Console.WriteLine("All checks passed.");
    }
```

and add these methods inside the class:

```csharp
    /// <summary>True when the action throws an AppError with this status code.</summary>
    private static bool Fails(Action action, int status)
    {
        try { action(); return false; }
        catch (AppError error) { return error.Status == status; }
    }

    private static void TestFee()
    {
        var city = new CityMap(MapData.BuildGraph(), baseFee: 15, feePerKm: 2);
        Check(city.Quote(13) == (41, 97), "fee to Makadi: 41 km, 15 + 2 x 41 = 97 EGP");
        Check(city.Quote(MapData.Shop) == (0, 15), "fee in the shop's own area: 0 km, 15 EGP");
        Check(Fails(() => city.Quote(15), 400) && Fails(() => city.Quote(-1), 400), "an unknown area is refused with 400");
    }

    private static void TestOrderRules()
    {
        var now = new DateTime(2026, 12, 7, 10, 0, 0, DateTimeKind.Utc);
        Guid rider = Guid.NewGuid();
        var order = new Order { Id = 1, Price = 100, DeliveryFee = 20 };

        Check(order.Status == OrderStatus.New && order.Total == 120, "a new order is New, total = price + fee");
        Check(Fails(() => order.Deliver(120, now), 409), "a New order cannot be delivered");
        Check(Fails(() => order.SendBack("Not home"), 409), "a New order cannot be sent back");

        order.Assign(rider);
        Check(order.Status == OrderStatus.WithRider && order.RiderId == rider, "assigning gives the order to the rider");

        order.TripId = 5;
        order.TripStop = 2;
        order.SendBack("Customer not home");
        Check(order.Status == OrderStatus.New && order.RiderId == null && order.TripId == null && order.TripStop == null
              && order.NotDeliveredReason == "Customer not home",
            "sending back frees the order from the rider and the trip and keeps the reason");

        order.Assign(rider);
        Check(order.NotDeliveredReason == null, "assigning again clears the reason");

        order.TripId = 7;
        order.TripStop = 1;
        order.Edit(order.PlaceId, 0, "Street 2", "Edited", 100, 20, false);
        Check(order.TripId == 7 && order.Address == "Street 2", "editing in the same area keeps the order in its trip");
        order.Edit(13, 41, "Villa 9", "Edited", 100, 20, false);
        Check(order.TripId == null && order.PlaceId == 13 && order.DistanceKm == 41, "a new area takes the order out of its trip");

        order.Deliver(120, now);
        Check(order.Status == OrderStatus.Delivered && order.CollectedAmount == 120 && order.DeliveredAt == now,
            "delivering keeps the amount and the time");
        Check(Fails(() => order.Cancel(now), 409) && Fails(() => order.Assign(rider), 409)
              && Fails(() => order.Edit(1, 3, "Street 1", "Edited", 10, 21, false), 409) && Fails(order.CheckDeletable, 409),
            "a delivered order cannot be cancelled, assigned, edited or deleted");

        order.FixAmount(110);
        Check(order.CollectedAmount == 110, "the leader can fix the amount of a delivered order");
        order.Undeliver();
        Check(order.Status == OrderStatus.WithRider && order.CollectedAmount == null && order.DeliveredAt == null && order.RiderId == rider,
            "undoing a delivery puts the order back with the same rider");
        Check(Fails(() => order.FixAmount(50), 409), "only a delivered order has an amount to fix");

        order.TripId = 9;
        order.Cancel(now);
        Check(order.Status == OrderStatus.Cancelled && order.CancelledAt == now && order.TripId == null,
            "cancelling stamps the time and takes the order out of the trip");
        Check(Fails(() => order.Edit(1, 3, "Street 1", "Edited", 10, 21, false), 409) && Fails(() => order.Assign(rider), 409),
            "a cancelled order cannot be edited or assigned");
        order.CheckDeletable(); // a cancelled order may be deleted: no exception

        var prepaid = new Order { Id = 2, Price = 300, DeliveryFee = 30, Prepaid = true };
        prepaid.Assign(rider);
        prepaid.Deliver(330, now);
        Check(prepaid.CollectedAmount == 0, "a prepaid order stores 0 collected, whatever the rider typed");
        prepaid.FixAmount(50);
        Check(prepaid.CollectedAmount == 0, "a prepaid order stays at 0 when the leader fixes the amount");
    }

    private static void TestEgyptTime()
    {
        // Egypt is UTC+2 in winter.
        var lateEvening = new DateTime(2026, 12, 7, 21, 30, 0, DateTimeKind.Utc); // 23:30 in Cairo
        Check(EgyptTime.DayOf(lateEvening) == new DateOnly(2026, 12, 7), "23:30 Cairo time counts for that day");
        Check(EgyptTime.DayOf(lateEvening.AddHours(1)) == new DateOnly(2026, 12, 8), "00:30 Cairo time counts for the next day");

        var (from, to) = EgyptTime.UtcRange(new DateOnly(2026, 12, 7));
        Check(from == new DateTime(2026, 12, 6, 22, 0, 0) && to == new DateTime(2026, 12, 7, 22, 0, 0),
            "7 December in Cairo runs from 22:00 UTC on the 6th to 22:00 UTC on the 7th");

        // Summer time starts at midnight on the last Friday of April, so 00:00 does not exist that day.
        var (springFrom, springTo) = EgyptTime.UtcRange(new DateOnly(2026, 4, 24));
        Check(springTo > springFrom, "the day summer time starts still has a valid range");
    }

    private static void TestInput()
    {
        Check(Input.Phone("+20 100-123-4567") == "201001234567", "a phone loses spaces, dashes and the leading +");
        Check(Fails(() => Input.Phone("123"), 400) && Fails(() => Input.Phone("010abc12345"), 400), "a short or non-digit phone is refused");
        Check(Input.CleanPhone("abc") == "" && Input.CleanPhone("010 12") == "01012", "CleanPhone gives digits, or nothing");
        Check(Input.Text("  Mona  ", "Name", 2, 60) == "Mona" && Fails(() => Input.Text(" M ", "Name", 2, 60), 400), "text is trimmed and its length checked");
        Check(Fails(() => Input.Number(100_001, "Price", 0, 100_000), 400) && Input.Number(0, "Price", 0, 100_000) == 0, "numbers are checked against their range");
        Check(Input.Email(" rider@wassal.test ") == "rider@wassal.test" && Fails(() => Input.Email("rider"), 400), "emails are checked");
        Check(Input.Day(null, new DateOnly(2026, 1, 1)) == new DateOnly(2026, 1, 1) && Input.Day("2026-12-07", default) == new DateOnly(2026, 12, 7)
              && Fails(() => Input.Day("7/12/2026", default), 400), "days are YYYY-MM-DD, or the default when missing");
    }
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `dotnet run --project backend -- --test`

Expected: the build fails with errors such as `The type or namespace name 'CityMap' could not be found`.

- [ ] **Step 3: Create `backend/AppError.cs`**

```csharp
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Wassal;

/// <summary>
/// A rule broken by a request, for example "this order is already delivered".
/// AppErrorHandler turns it into a ProblemDetails answer with this status code.
/// </summary>
public class AppError(int status, string title, string detail) : Exception(detail)
{
    public int Status { get; } = status;
    public string Title { get; } = title;

    public static AppError BadRequest(string detail) => new(400, "Check the input", detail);
    public static AppError Unauthorized(string detail) => new(401, "Not logged in", detail);
    public static AppError Forbidden(string detail) => new(403, "Not allowed", detail);
    public static AppError NotFound(string detail) => new(404, "Not found", detail);
    public static AppError Conflict(string detail) => new(409, "Cannot do that now", detail);
}

public static class IdentityResultExtensions
{
    /// <summary>Identity reports failures as a result, not an exception; this makes them a 400.</summary>
    public static void ThrowIfFailed(this IdentityResult result)
    {
        if (!result.Succeeded)
            throw AppError.BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}

/// <summary>Writes AppError, and two database conflicts, as ProblemDetails. Anything else stays a 500.</summary>
public class AppErrorHandler(IProblemDetailsService problems) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        AppError? error = exception switch
        {
            AppError app => app,
            DbUpdateConcurrencyException => AppError.Conflict("This order was changed by someone else. Reload and try again."),
            DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 } } =>
                AppError.Conflict("This value is already used by another record."),
            _ => null,
        };
        if (error is null) return false;

        context.Response.StatusCode = error.Status;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = new ProblemDetails { Status = error.Status, Title = error.Title, Detail = error.Message },
            Exception = exception,
        });
    }
}
```

- [ ] **Step 4: Create `backend/Input.cs`**

```csharp
using System.Globalization;
using System.Net.Mail;

namespace Wassal;

/// <summary>The input limits of the design (section 4.9). Each one returns the cleaned value or throws a 400.</summary>
public static class Input
{
    public static string Text(string? value, string field, int min, int max)
    {
        string text = (value ?? "").Trim();
        if (text.Length < min || text.Length > max)
            throw AppError.BadRequest($"{field} must be {min} to {max} characters.");
        return text;
    }

    public static int Number(int value, string field, int min, int max)
    {
        if (value < min || value > max)
            throw AppError.BadRequest($"{field} must be a whole number from {min} to {max}.");
        return value;
    }

    /// <summary>Removes spaces, dashes and a leading +. Returns "" when what is left is not all digits.</summary>
    public static string CleanPhone(string? value)
    {
        string text = (value ?? "").Replace(" ", "").Replace("-", "").Trim();
        if (text.StartsWith('+')) text = text[1..];
        return text.Length > 0 && text.All(char.IsAsciiDigit) ? text : "";
    }

    public static string Phone(string? value)
    {
        string phone = CleanPhone(value);
        if (phone.Length is < 7 or > 15)
            throw AppError.BadRequest("Mobile number must be 7 to 15 digits.");
        return phone;
    }

    public static string Email(string? value)
    {
        string email = (value ?? "").Trim();
        if (email.Length > 100 || !MailAddress.TryCreate(email, out MailAddress? parsed) || parsed.Address != email)
            throw AppError.BadRequest("Enter a valid email address.");
        return email;
    }

    /// <summary>A day written YYYY-MM-DD, or the fallback when nothing was sent.</summary>
    public static DateOnly Day(string? value, DateOnly fallback)
    {
        if (string.IsNullOrWhiteSpace(value)) return fallback;
        if (!DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly day))
            throw AppError.BadRequest("Dates are written YYYY-MM-DD.");
        return day;
    }
}
```

- [ ] **Step 5: Create `backend/EgyptTime.cs`**

```csharp
namespace Wassal;

/// <summary>
/// "A day" in Wassal is a day in Egypt, whatever the server's own clock is.
/// Times are stored in UTC; these helpers turn them into Cairo days and back.
/// </summary>
public static class EgyptTime
{
    public static readonly TimeZoneInfo Zone = FindZone();

    public static DateOnly DayOf(DateTime utc) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone));

    public static DateOnly Today() => DayOf(DateTime.UtcNow);

    /// <summary>The UTC moment a Cairo day starts, and the moment the next one starts.</summary>
    public static (DateTime From, DateTime To) UtcRange(DateOnly day) => (StartUtc(day), StartUtc(day.AddDays(1)));

    private static DateTime StartUtc(DateOnly day)
    {
        DateTime local = day.ToDateTime(TimeOnly.MinValue);
        // On the first day of summer time the clocks jump from 00:00 to 01:00, so the day starts at 01:00.
        if (Zone.IsInvalidTime(local)) local = local.AddHours(1);
        return TimeZoneInfo.ConvertTimeToUtc(local, Zone);
    }

    private static TimeZoneInfo FindZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time"); }
    }
}
```

- [ ] **Step 6: Create `backend/CityMap.cs`**

Task 4 adds a `Load` method that reads the map from the database.

```csharp
using Wassal.Data;

namespace Wassal;

/// <summary>
/// The city map, built once. The map never changes while the app runs, and Graph only
/// reads it after loading, so every request can share one CityMap without a lock.
/// </summary>
public class CityMap
{
    private readonly int[] fromShop;

    public CityMap(Graph graph, int baseFee, int feePerKm)
    {
        Graph = graph;
        BaseFee = baseFee;
        FeePerKm = feePerKm;
        fromShop = graph.ShortestPaths(MapData.Shop).dist;
    }

    public Graph Graph { get; }
    public int BaseFee { get; }
    public int FeePerKm { get; }

    public bool IsPlace(int id) => id >= 0 && id < Graph.Order;

    public int RequirePlace(int id) => IsPlace(id) ? id : throw AppError.BadRequest("Unknown area.");

    public string NameOf(int id) => Graph.Names[id];

    /// <summary>The shortest distance from the shop (Dijkstra) and the fee: BaseFee + FeePerKm x km.</summary>
    public (int DistanceKm, int DeliveryFee) Quote(int placeId)
    {
        RequirePlace(placeId);
        int km = fromShop[placeId];
        if (!Graph.Reachable(km)) throw AppError.Conflict($"The shop has no road to {NameOf(placeId)}.");
        return (km, BaseFee + FeePerKm * km);
    }
}
```

- [ ] **Step 7: Create `backend/Data/Entities.cs`**

```csharp
using Microsoft.AspNetCore.Identity;

namespace Wassal.Data;

public static class Roles
{
    public const string Leader = "Leader";
    public const string Rider = "Rider";
    public static readonly string[] All = [Leader, Rider];
}

/// <summary>A login. The email is the user name. Leader or Rider, by Identity role.</summary>
public class AppUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = "";

    /// <summary>True for every password someone else gave: the first leader, a new account, a reset.</summary>
    public bool MustChangePassword { get; set; }
}

public class Place
{
    public int Id { get; set; } // 0 to 14, the graph's matrix index; 0 is the shop
    public string Name { get; set; } = "";
}

public class Road
{
    public int Id { get; set; }
    public int FromPlaceId { get; set; }
    public int ToPlaceId { get; set; }
    public int Km { get; set; }
}

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Phone { get; set; } = ""; // digits only, unique
    public int PlaceId { get; set; }
    public string Address { get; set; } = "";
}

public class Trip
{
    public int Id { get; set; }
    public Guid RiderId { get; set; }
    public DateTime StartedAt { get; set; }
}

public class RefreshToken
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public string TokenHash { get; set; } = ""; // SHA-256 of the token, never the token itself
    public DateTime ExpiresAt { get; set; }
}

public enum OrderStatus { New, WithRider, Delivered, Cancelled }

/// <summary>
/// A delivery. Its status is worked out from the other columns, so it can never disagree
/// with them, and every change of status goes through one of the methods below (design 4.5).
/// </summary>
public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public int PlaceId { get; set; }
    public string Address { get; set; } = "";
    public string Description { get; set; } = "";
    public int Price { get; set; }
    public int DistanceKm { get; set; }
    public int DeliveryFee { get; set; }
    public bool Prepaid { get; set; }
    public Guid? RiderId { get; set; }
    public AppUser? Rider { get; set; }
    public int? TripId { get; set; }
    public int? TripStop { get; set; }
    public int? CollectedAmount { get; set; }
    public string? NotDeliveredReason { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public int Total => Price + DeliveryFee;

    public OrderStatus Status =>
        CancelledAt != null ? OrderStatus.Cancelled
        : DeliveredAt != null ? OrderStatus.Delivered
        : RiderId != null ? OrderStatus.WithRider
        : OrderStatus.New;

    private bool IsOpen => Status is OrderStatus.New or OrderStatus.WithRider;

    public void Assign(Guid riderId)
    {
        Require(IsOpen, "assigned");
        RiderId = riderId;
        NotDeliveredReason = null;
        LeaveTrip();
    }

    public void Cancel(DateTime now)
    {
        Require(IsOpen, "cancelled");
        CancelledAt = now;
        LeaveTrip();
    }

    public void Deliver(int amount, DateTime now)
    {
        Require(Status == OrderStatus.WithRider, "delivered");
        DeliveredAt = now;
        CollectedAmount = Prepaid ? 0 : amount;
    }

    public void SendBack(string reason)
    {
        Require(Status == OrderStatus.WithRider, "sent back");
        RiderId = null;
        NotDeliveredReason = reason;
        LeaveTrip();
    }

    public void Undeliver()
    {
        Require(Status == OrderStatus.Delivered, "marked not delivered");
        DeliveredAt = null;
        CollectedAmount = null;
    }

    public void FixAmount(int amount)
    {
        Require(Status == OrderStatus.Delivered, "given a new amount");
        CollectedAmount = Prepaid ? 0 : amount;
    }

    /// <summary>The leader's edit. In a new area the trip's stop order no longer fits, so the order leaves the trip.</summary>
    public void Edit(int placeId, int distanceKm, string address, string description, int price, int deliveryFee, bool prepaid)
    {
        Require(IsOpen, "edited");
        if (placeId != PlaceId) LeaveTrip();
        PlaceId = placeId;
        DistanceKm = distanceKm;
        Address = address;
        Description = description;
        Price = price;
        DeliveryFee = deliveryFee;
        Prepaid = prepaid;
    }

    public void CheckDeletable() => Require(Status != OrderStatus.Delivered, "deleted");

    public void LeaveTrip()
    {
        TripId = null;
        TripStop = null;
    }

    private void Require(bool allowed, string action)
    {
        if (allowed) return;
        string state = Status switch
        {
            OrderStatus.New => "waiting for a rider",
            OrderStatus.WithRider => "with a rider",
            OrderStatus.Delivered => "delivered",
            _ => "cancelled",
        };
        throw AppError.Conflict($"Order {Id} is {state}, so it cannot be {action}.");
    }
}
```

- [ ] **Step 8: Run the tests to see them pass**

Run: `dotnet run --project backend -- --test`

Expected: every earlier check, then

```
ok  fee to Makadi: 41 km, 15 + 2 x 41 = 97 EGP
ok  fee in the shop's own area: 0 km, 15 EGP
ok  an unknown area is refused with 400
ok  a new order is New, total = price + fee
...
ok  days are YYYY-MM-DD, or the default when missing
All checks passed.
```

Then `dotnet build backend`: `0 Warning(s)`, `0 Error(s)`.

- [ ] **Step 9: Commit**

```bash
git add backend
git commit -m "Order rules on the entity, delivery fee, Cairo days and input limits, with self-tests"
```

---

### Task 4: Database, startup and Swagger

**Files:**
- Create: `backend/Data/AppDbContext.cs`, `backend/Data/DbSeeder.cs`, `backend/OpenApiSetup.cs`, `backend/appsettings.json`, `backend/Data/Migrations/*` (generated)
- Modify: `backend/CityMap.cs` (add `Load`), `backend/Program.cs` (replace)

**Interfaces:**
- Consumes: entities, `MapData`, `CityMap`, `AppError`, `AppErrorHandler` (Tasks 1 and 3).
- Produces: `AppDbContext` with `Places`, `Roads`, `Customers`, `Orders`, `Trips`, `RefreshTokens` and the Identity sets `Users`, `Roles`, `UserRoles`; `CityMap` registered as a singleton; `UserManager<AppUser>` and `RoleManager<IdentityRole<Guid>>` registered; JWT bearer authentication; the "change your password first" middleware; Swagger at `/swagger`. Seeded: the two roles, the map, the first leader, 7 demo customers each with one order.

- [ ] **Step 1: Create `backend/Data/AppDbContext.cs`**

```csharp
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Wassal.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Place> Places => Set<Place>();
    public DbSet<Road> Roads => Set<Road>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        // Every time is stored in UTC; reading it back marks it as UTC so the JSON ends in "Z".
        configuration.Properties<DateTime>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<AppUser>().Property(u => u.FullName).HasMaxLength(60);

        builder.Entity<Place>(place =>
        {
            place.Property(p => p.Id).ValueGeneratedNever(); // the graph's matrix index, set by the seeder
            place.Property(p => p.Name).HasMaxLength(40);
        });

        builder.Entity<Road>(road =>
        {
            road.HasOne<Place>().WithMany().HasForeignKey(r => r.FromPlaceId).OnDelete(DeleteBehavior.Restrict);
            road.HasOne<Place>().WithMany().HasForeignKey(r => r.ToPlaceId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Customer>(customer =>
        {
            customer.Property(c => c.Name).HasMaxLength(60);
            customer.Property(c => c.Phone).HasMaxLength(15);
            customer.HasIndex(c => c.Phone).IsUnique();
            customer.Property(c => c.Address).HasMaxLength(200);
            customer.HasOne<Place>().WithMany().HasForeignKey(c => c.PlaceId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Order>(order =>
        {
            order.Ignore(o => o.Status);
            order.Ignore(o => o.Total);
            order.Property(o => o.Address).HasMaxLength(200);
            order.Property(o => o.Description).HasMaxLength(200);
            order.Property(o => o.NotDeliveredReason).HasMaxLength(200);
            order.Property(o => o.RowVersion).IsRowVersion(); // two people changing one order: the second gets 409
            order.HasOne(o => o.Customer).WithMany().HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne<Place>().WithMany().HasForeignKey(o => o.PlaceId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne(o => o.Rider).WithMany().HasForeignKey(o => o.RiderId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne<Trip>().WithMany().HasForeignKey(o => o.TripId).OnDelete(DeleteBehavior.Restrict);
            order.HasIndex(o => o.CreatedAt);
            order.HasIndex(o => o.DeliveredAt);
        });

        builder.Entity<Trip>().HasOne<AppUser>().WithMany().HasForeignKey(t => t.RiderId).OnDelete(DeleteBehavior.Restrict);

        builder.Entity<RefreshToken>(token =>
        {
            token.Property(t => t.TokenHash).HasMaxLength(64);
            token.HasIndex(t => t.TokenHash).IsUnique();
            token.HasOne<AppUser>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }

    internal sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
        value => value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
```

- [ ] **Step 2: Add `Load` to `backend/CityMap.cs`**

Add `using Microsoft.EntityFrameworkCore;` at the top, next to `using Wassal.Data;`, and add this method inside the class, after the constructor:

```csharp
    /// <summary>Reads the map from the database. Registered as a singleton factory, so it runs once.</summary>
    public static CityMap Load(IServiceProvider services)
    {
        using IServiceScope scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        string[] names = db.Places.AsNoTracking().OrderBy(p => p.Id).Select(p => p.Name).ToArray();
        var graph = new Graph(names);
        foreach (Road road in db.Roads.AsNoTracking()) graph.AddRoad(road.FromPlaceId, road.ToPlaceId, road.Km);

        var config = services.GetRequiredService<IConfiguration>();
        return new CityMap(graph, config.GetValue("Delivery:BaseFee", 15), config.GetValue("Delivery:FeePerKm", 2));
    }
```

- [ ] **Step 3: Create `backend/Data/DbSeeder.cs`**

```csharp
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Data;

/// <summary>
/// Runs at every start; each step only does something when it is missing:
/// the two roles, the map, the first leader, and (when SeedDemoData is true) 7 demo customers.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        await using AsyncServiceScope scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        foreach (string role in Roles.All)
            if (!await roles.RoleExistsAsync(role))
                Ensure(await roles.CreateAsync(new IdentityRole<Guid>(role)), "role " + role);

        if (!await db.Places.AnyAsync())
        {
            db.Places.AddRange(MapData.Places.Select((name, id) => new Place { Id = id, Name = name }));
            db.Roads.AddRange(MapData.Roads.Select(r => new Road { FromPlaceId = r.From, ToPlaceId = r.To, Km = r.Km }));
            await db.SaveChangesAsync();
        }

        if ((await users.GetUsersInRoleAsync(Roles.Leader)).Count == 0)
        {
            string Need(string key) => config[key] is { Length: > 0 } value
                ? value
                : throw new InvalidOperationException(
                    $"The database has no leader yet, and {key} is missing. In the backend folder run: dotnet user-secrets set \"{key}\" \"<value>\"");

            string email = Need("FirstLeader:Email");
            var leader = new AppUser { UserName = email, Email = email, FullName = Need("FirstLeader:Name"), MustChangePassword = true };
            Ensure(await users.CreateAsync(leader, Need("FirstLeader:Password")), "first leader");
            Ensure(await users.AddToRoleAsync(leader, Roles.Leader), "first leader's role");
        }

        if (config.GetValue("SeedDemoData", true) && !await db.Customers.AnyAsync())
        {
            var city = scope.ServiceProvider.GetRequiredService<CityMap>();
            (string name, string place, int price, string description)[] demo =
            {
                ("Ahmed Hassan", "El Dahar", 120, "2 pizza + Pepsi"),
                ("Mona Ali", "Sakkala", 85, "Panadol + vitamin C"),
                ("Youssef Adel", "El Gouna", 300, "Weekly groceries"),
                ("Sara Mahmoud", "Hurghada University", 60, "Koshary for two"),
                ("Karim Nabil", "Makadi", 450, "Party order"),
                ("Nour Ibrahim", "El Mamsha", 150, "Shawarma meal"),
                ("Hana Samir", "Senzo Mall", 210, "Baby milk + diapers"),
            };
            for (int i = 0; i < demo.Length; i++)
            {
                int placeId = Array.IndexOf(MapData.Places, demo[i].place);
                var (km, fee) = city.Quote(placeId);
                var customer = new Customer
                {
                    Name = demo[i].name,
                    Phone = "0100000000" + i, // fake numbers: 01000000000 to 01000000006
                    PlaceId = placeId,
                    Address = $"Street {10 + i}, Building {i + 1}",
                };
                db.Orders.Add(new Order
                {
                    Customer = customer,
                    PlaceId = placeId,
                    Address = customer.Address,
                    Description = demo[i].description,
                    Price = demo[i].price,
                    DistanceKm = km,
                    DeliveryFee = fee,
                    CreatedAt = DateTime.UtcNow,
                });
            }
            await db.SaveChangesAsync();
        }
    }

    private static void Ensure(IdentityResult result, string what)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Seeding the {what} failed: " + string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}
```

- [ ] **Step 4: Create `backend/OpenApiSetup.cs`**

HHMS's `Middleware/OpenApiSetup.cs` with Wassal's namespace and texts.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace Wassal;

/// <summary>Adds the "Authorize" button to Swagger and marks which endpoints need a token.</summary>
public static class OpenApiSetup
{
    private const string SchemeName = "Bearer";

    public static OpenApiOptions AddJwtBearer(this OpenApiOptions options)
    {
        options.AddDocumentTransformer((document, _, _) =>
        {
            document.Info.Title = "Wassal API";
            document.Info.Description = "Log in with POST /api/v1/auth/login, copy the accessToken, then press Authorize and paste it.";
            document.Components ??= new OpenApiComponents();
            document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
            document.Components.SecuritySchemes[SchemeName] = new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
            };
            return Task.CompletedTask;
        });

        options.AddOperationTransformer((operation, context, _) =>
        {
            var metadata = context.Description.ActionDescriptor.EndpointMetadata;
            if (!metadata.OfType<IAuthorizeData>().Any() || metadata.OfType<IAllowAnonymous>().Any())
                return Task.CompletedTask;

            operation.Security ??= new List<OpenApiSecurityRequirement>();
            operation.Security.Add(new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference(SchemeName, context.Document)] = new List<string>(),
            });
            return Task.CompletedTask;
        });

        return options;
    }
}
```

- [ ] **Step 5: Create `backend/appsettings.json`**

No secret goes in this file.

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Warning"
    }
  },
  "AllowedHosts": "*",
  "Delivery": {
    "BaseFee": 15,
    "FeePerKm": 2
  },
  "Auth": {
    "AccessTokenMinutes": 15,
    "RefreshTokenDays": 7
  },
  "Jwt": {
    "Issuer": "Wassal",
    "Audience": "Wassal"
  },
  "MigrateDatabaseOnStartup": false,
  "SeedDemoData": true
}
```

- [ ] **Step 6: Replace `backend/Program.cs`**

```csharp
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Wassal;
using Wassal.Data;

if (args.Contains("--test"))
{
    SelfTest.Run();
    return;
}

var builder = WebApplication.CreateBuilder(args);

// Secrets live in user secrets (locally) or in appsettings.Production.json written by deploy.ps1, never in a project file.
string Secret(string key, string example) =>
    builder.Configuration[key] is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException(
            $"{key} is missing. In the backend folder run: dotnet user-secrets set \"{key}\" \"{example}\"");

// Database, and the map loaded from it once
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(Secret("ConnectionStrings:DefaultConnection", "<connection string from Seif>")));
builder.Services.AddSingleton<CityMap>(CityMap.Load);

// Accounts, with HHMS's password rules
builder.Services.AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireDigit = true;
        options.Password.RequireNonAlphanumeric = false;
    })
    .AddRoles<IdentityRole<Guid>>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Access tokens (JWT), checked on every request
string jwtKey = Secret("Jwt:Key", "<at least 32 random characters>");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            RoleClaimType = "role",
            NameClaimType = "sub",
        };
    });
builder.Services.AddAuthorization();

// Errors as ProblemDetails
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AppErrorHandler>();

builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi(options => options.AddJwtBearer());

var app = builder.Build();

if (app.Configuration.GetValue<bool>("MigrateDatabaseOnStartup"))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}
await DbSeeder.SeedAsync(app.Services);

app.UseExceptionHandler();
app.UseStatusCodePages();
if (!app.Environment.IsDevelopment()) app.UseHttpsRedirection();

app.MapOpenApi();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/openapi/v1.json", "Wassal API v1");
    options.DocumentTitle = "Wassal API";
    options.EnablePersistAuthorization();
});

// The built frontend, when deploy.ps1 copied it into wwwroot; otherwise / opens Swagger.
if (app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
    app.MapFallbackToFile("{*path:nonfile:regex(^(?!api/).*$)}", "index.html");
}
else
{
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

app.UseAuthentication();

// Until a user changes a password someone else gave him, only /api/v1/auth answers him.
// A middleware, not a default policy: ASP.NET skips the default policy on endpoints that name a role.
app.Use(async (context, next) =>
{
    if (context.User.HasClaim("mcp", "true")
        && context.Request.Path.StartsWithSegments("/api")
        && !context.Request.Path.StartsWithSegments("/api/v1/auth"))
        throw AppError.Forbidden("Change your password first.");
    await next(context);
});

app.UseAuthorization();
app.MapControllers();

app.Run();
```

- [ ] **Step 7: Set the local secrets**

```bash
cd backend
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=.;Database=Wassal;Trusted_Connection=True;TrustServerCertificate=True"
dotnet user-secrets set "Jwt:Key" "$(node -e "console.log(require('crypto').randomBytes(48).toString('base64'))")"
dotnet user-secrets set "FirstLeader:Name" "Test Leader"
dotnet user-secrets set "FirstLeader:Email" "leader@wassal.test"
dotnet user-secrets set "FirstLeader:Password" "Leader123"
dotnet user-secrets list | sed -E 's/(Jwt:Key = ).*/\1(hidden)/'
cd ..
```

Expected: five keys listed. These are test values for the local database only.

- [ ] **Step 8: Create the migration and the local database**

```bash
dotnet ef migrations add InitialCreate --project backend --output-dir Data/Migrations
dotnet ef database update --project backend
```

Expected: `Done.` after each. `backend/Data/Migrations/` holds `*_InitialCreate.cs`, its designer file and `AppDbContextModelSnapshot.cs`. If `dotnet ef` warns that the tools (10.0.11) are older than the runtime (10.0.12), that is harmless.

- [ ] **Step 9: Start the API and check it**

Start it in its own terminal (or as a background job) and leave it running:

```bash
dotnet run --project backend
```

Expected: `Now listening on: http://localhost:5250`.

In another terminal:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5250/swagger/index.html
curl -s http://localhost:5250/openapi/v1.json | grep -o '"title":"Wassal API"'
sqlcmd -S . -E -d Wassal -h -1 -W -Q "SET NOCOUNT ON; SELECT (SELECT COUNT(*) FROM Places), (SELECT COUNT(*) FROM Roads), (SELECT COUNT(*) FROM Customers), (SELECT COUNT(*) FROM Orders), (SELECT COUNT(*) FROM AspNetUsers), (SELECT Name FROM Places WHERE Id = 0)"
```

Expected: `200`, `"title":"Wassal API"`, and `15 22 7 7 1 Shop`.

Stop the API (Ctrl+C), start it again, and run the `sqlcmd` line again: still `15 22 7 7 1 Shop` (seeding does not repeat).

- [ ] **Step 10: Run the self-test again**

Run: `dotnet run --project backend -- --test`

Expected: `All checks passed.` (the self-test needs no database).

- [ ] **Step 11: Commit**

```bash
git add backend
git commit -m "SQL Server with EF Core: tables, first migration, seeding, Identity and JWT setup, Swagger"
```

---

### Task 5: Login, refresh tokens and the forced password change

**Files:**
- Create: `backend/TokenService.cs`, `backend/Controllers/AuthController.cs`
- Modify: `backend/Program.cs` (register `TokenService`)

**Interfaces:**
- Consumes: `AppDbContext`, `AppUser`, `RefreshToken`, `AppError` (Tasks 3 and 4).
- Produces: `TokenService` (`RefreshCookie` = `"wassal_refresh"`, `RefreshPath` = `"/api/v1/auth"`, `RefreshDays`, `CreateAccessToken(AppUser, string role)` → `(string Token, DateTime ExpiresAt)`, static `NewRefreshToken()`, static `Hash(string)`); `ClaimsPrincipal.Id()` → `Guid`; endpoints `POST /api/v1/auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`; JSON `TokenResponse {accessToken, expiresAt, user}`, `MeView {id, name, email, role, mustChangePassword}`.

- [ ] **Step 1: Create `backend/TokenService.cs`**

```csharp
using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Wassal.Data;

namespace Wassal;

/// <summary>
/// Access tokens: short JWTs the frontend keeps in memory and sends with every request.
/// Refresh tokens: random strings in an HttpOnly cookie; the database keeps only their hash.
/// </summary>
public class TokenService(IConfiguration config)
{
    public const string RefreshCookie = "wassal_refresh";
    public const string RefreshPath = "/api/v1/auth";

    public int RefreshDays => config.GetValue("Auth:RefreshTokenDays", 7);

    public (string Token, DateTime ExpiresAt) CreateAccessToken(AppUser user, string role)
    {
        DateTime expiresAt = DateTime.UtcNow.AddMinutes(config.GetValue("Auth:AccessTokenMinutes", 15));
        var claims = new List<Claim>
        {
            new("sub", user.Id.ToString()),
            new("role", role),
            new("name", user.FullName),
            new("email", user.Email ?? ""),
        };
        if (user.MustChangePassword) claims.Add(new("mcp", "true")); // read by the middleware in Program.cs

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = config["Jwt:Issuer"],
            Audience = config["Jwt:Audience"],
            Subject = new ClaimsIdentity(claims),
            Expires = expiresAt,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!)), SecurityAlgorithms.HmacSha256),
        };
        return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }

    public static string NewRefreshToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

public static class UserExtensions
{
    /// <summary>The logged-in user's id, from the token's "sub" claim.</summary>
    public static Guid Id(this ClaimsPrincipal user) => Guid.Parse(user.FindFirst("sub")!.Value);
}
```

- [ ] **Step 2: Register it in `backend/Program.cs`**

After the line `builder.Services.AddAuthorization();` add:

```csharp
builder.Services.AddSingleton<TokenService>();
```

- [ ] **Step 3: Create `backend/Controllers/AuthController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(AppDbContext db, UserManager<AppUser> users, TokenService tokens) : ControllerBase
{
    public record LoginRequest(string? Email, string? Password);
    public record ChangePasswordRequest(string? CurrentPassword, string? NewPassword);
    public record MeView(Guid Id, string Name, string Email, string Role, bool MustChangePassword);
    public record TokenResponse(string AccessToken, DateTime ExpiresAt, MeView User);

    [HttpPost("login")]
    public async Task<TokenResponse> Login(LoginRequest request)
    {
        AppUser? user = await users.FindByEmailAsync((request.Email ?? "").Trim());

        // Same answer for a wrong email and a wrong password, so nobody can test which emails exist.
        if (user is null || !await users.CheckPasswordAsync(user, request.Password ?? ""))
            throw AppError.Unauthorized("Wrong email or password.");
        if (await users.IsLockedOutAsync(user))
            throw AppError.Unauthorized("This account is disabled. Contact your leader.");

        return await IssueAsync(user);
    }

    [HttpPost("refresh")]
    public async Task<TokenResponse> Refresh()
    {
        string? token = Request.Cookies[TokenService.RefreshCookie];
        RefreshToken? stored = null;
        if (token is not null)
        {
            string hash = TokenService.Hash(token);
            stored = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash);
        }
        if (stored is null || stored.ExpiresAt <= DateTime.UtcNow)
        {
            ClearCookie();
            throw AppError.Unauthorized("Please log in again.");
        }

        // Each refresh token works once: it is replaced by a new one.
        db.RefreshTokens.Remove(stored);
        AppUser? user = await users.FindByIdAsync(stored.UserId.ToString());
        if (user is null || await users.IsLockedOutAsync(user))
        {
            await db.SaveChangesAsync();
            ClearCookie();
            throw AppError.Unauthorized("Please log in again.");
        }
        return await IssueAsync(user);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        string? token = Request.Cookies[TokenService.RefreshCookie];
        if (token is not null)
        {
            string hash = TokenService.Hash(token);
            await db.RefreshTokens.Where(t => t.TokenHash == hash).ExecuteDeleteAsync();
        }
        ClearCookie();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<MeView> Me() => await DescribeAsync(await CurrentUserAsync());

    [Authorize]
    [HttpPost("change-password")]
    public async Task<TokenResponse> ChangePassword(ChangePasswordRequest request)
    {
        AppUser user = await CurrentUserAsync();
        IdentityResult changed = await users.ChangePasswordAsync(user, request.CurrentPassword ?? "", request.NewPassword ?? "");
        if (!changed.Succeeded)
            throw AppError.BadRequest(changed.Errors.Any(e => e.Code == "PasswordMismatch")
                ? "The current password is wrong."
                : string.Join(" ", changed.Errors.Select(e => e.Description)));

        user.MustChangePassword = false;
        (await users.UpdateAsync(user)).ThrowIfFailed();

        // Every other phone has to log in again; this one gets a fresh pair.
        await db.RefreshTokens.Where(t => t.UserId == user.Id).ExecuteDeleteAsync();
        return await IssueAsync(user);
    }

    private async Task<TokenResponse> IssueAsync(AppUser user)
    {
        MeView me = await DescribeAsync(user);
        var (accessToken, expiresAt) = tokens.CreateAccessToken(user, me.Role);

        DateTime now = DateTime.UtcNow, refreshExpires = now.AddDays(tokens.RefreshDays);
        string refreshToken = TokenService.NewRefreshToken();
        await db.RefreshTokens.Where(t => t.UserId == user.Id && t.ExpiresAt <= now).ExecuteDeleteAsync(); // tidy up
        db.RefreshTokens.Add(new RefreshToken { UserId = user.Id, TokenHash = TokenService.Hash(refreshToken), ExpiresAt = refreshExpires });
        await db.SaveChangesAsync();

        Response.Cookies.Append(TokenService.RefreshCookie, refreshToken, CookieOptions(refreshExpires));
        return new TokenResponse(accessToken, expiresAt, me);
    }

    private void ClearCookie() => Response.Cookies.Delete(TokenService.RefreshCookie, CookieOptions(null));

    private static CookieOptions CookieOptions(DateTime? expires) => new()
    {
        HttpOnly = true,              // page scripts cannot read it
        Secure = true,                // https only (browsers also accept it on http://localhost)
        SameSite = SameSiteMode.Strict,
        Path = TokenService.RefreshPath,
        Expires = expires,
    };

    private async Task<MeView> DescribeAsync(AppUser user)
    {
        IList<string> roles = await users.GetRolesAsync(user);
        return new MeView(user.Id, user.FullName, user.Email ?? "", roles.FirstOrDefault() ?? "", user.MustChangePassword);
    }

    private async Task<AppUser> CurrentUserAsync() =>
        await users.FindByIdAsync(User.Id().ToString()) ?? throw AppError.Unauthorized("Please log in again.");
}
```

- [ ] **Step 4: Build**

Run: `dotnet build backend`

Expected: `0 Warning(s)`, `0 Error(s)`.

- [ ] **Step 5: Check login, the forced password change and refresh**

Restart the API (`dotnet run --project backend`). Then:

```bash
API=http://localhost:5250/api/v1
JAR=$(mktemp)
token() { sed -E 's/.*"accessToken":"([^"]+)".*/\1/'; }

curl -s -c $JAR -H 'Content-Type: application/json' -d '{"email":"leader@wassal.test","password":"Leader123"}' $API/auth/login | tee /dev/stderr | token > /tmp/wassal-t
echo
curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $(cat /tmp/wassal-t)" $API/orders
curl -s -w "\n" -H 'Content-Type: application/json' -d '{"email":"leader@wassal.test","password":"wrong"}' $API/auth/login
curl -s -c $JAR -b $JAR -H "Authorization: Bearer $(cat /tmp/wassal-t)" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"Leader123","newPassword":"Leader1234"}' $API/auth/change-password | grep -o '"mustChangePassword":[a-z]*'
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -c $JAR -X POST $API/auth/refresh
cp $JAR /tmp/wassal-old-jar
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -c $JAR -X POST $API/auth/refresh
curl -s -o /dev/null -w "%{http_code}\n" -b /tmp/wassal-old-jar -X POST $API/auth/refresh
cp $JAR /tmp/wassal-old-jar
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -c $JAR -X POST $API/auth/logout
curl -s -o /dev/null -w "%{http_code}\n" -b /tmp/wassal-old-jar -X POST $API/auth/refresh
```

Expected, in order:
1. The login JSON with `"role":"Leader"` and `"mustChangePassword":true`.
2. `403` (any `/api` path outside `/api/v1/auth` is refused until the password changes).
3. A ProblemDetails with `"status":401` and `"detail":"Wrong email or password."`.
4. `"mustChangePassword":false`.
5. `200`, then `200` (the cookie rotates), then `401` (the old cookie no longer works).
6. `204` for logout, then `401` (the token is gone from the database, not only from the jar).

From now on the local leader's password is `Leader1234`.

- [ ] **Step 6: Commit**

```bash
git add backend
git commit -m "Login with refresh tokens in an HttpOnly cookie, and the forced first password change"
```

---

### Task 6: Accounts

**Files:**
- Create: `backend/Controllers/UsersController.cs`

**Interfaces:**
- Consumes: `UserManager<AppUser>`, `AppDbContext`, `Roles`, `Input`, `AppError`, `ClaimsPrincipal.Id()`.
- Produces: `GET /api/v1/users` → `[{id, name, email, role, active}]`; `POST /users {name, email, role, password}` → 201 `UserView`; `POST /users/{id}/disable`, `POST /users/{id}/enable`, `POST /users/{id}/reset-password {password}` → 204. Leader only.

- [ ] **Step 1: Create `backend/Controllers/UsersController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

/// <summary>The leader creates every account; there is no sign-up.</summary>
[ApiController]
[Route("api/v1/users")]
[Authorize(Roles = Roles.Leader)]
public class UsersController(AppDbContext db, UserManager<AppUser> users) : ControllerBase
{
    public record UserView(Guid Id, string Name, string Email, string Role, bool Active);
    public record CreateUserRequest(string? Name, string? Email, string? Role, string? Password);
    public record PasswordRequest(string? Password);

    [HttpGet]
    public async Task<List<UserView>> List()
    {
        DateTimeOffset now = DateTimeOffset.UtcNow;
        return await (from user in db.Users
                      join userRole in db.UserRoles on user.Id equals userRole.UserId
                      join role in db.Roles on userRole.RoleId equals role.Id
                      orderby role.Name, user.FullName // "Leader" sorts before "Rider"
                      select new UserView(user.Id, user.FullName, user.Email!, role.Name!,
                          !(user.LockoutEnd != null && user.LockoutEnd > now)))
            .ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateUserRequest request)
    {
        string name = Input.Text(request.Name, "Name", 2, 60);
        string email = Input.Email(request.Email);
        if (request.Role is not (Roles.Leader or Roles.Rider))
            throw AppError.BadRequest("Role must be Leader or Rider.");
        if (await users.FindByEmailAsync(email) is not null)
            throw AppError.Conflict("An account with this email already exists.");

        var user = new AppUser { UserName = email, Email = email, FullName = name, MustChangePassword = true };
        (await users.CreateAsync(user, request.Password ?? "")).ThrowIfFailed(); // also checks the password rules
        (await users.AddToRoleAsync(user, request.Role)).ThrowIfFailed();
        return Created($"/api/v1/users/{user.Id}", new UserView(user.Id, name, email, request.Role, true));
    }

    [HttpPost("{id:guid}/disable")]
    public async Task<IActionResult> Disable(Guid id)
    {
        if (id == User.Id()) throw AppError.Conflict("You cannot disable your own account.");
        AppUser user = await FindAsync(id);
        (await users.SetLockoutEnabledAsync(user, true)).ThrowIfFailed();
        (await users.SetLockoutEndDateAsync(user, DateTimeOffset.MaxValue)).ThrowIfFailed(); // HHMS's way
        await db.RefreshTokens.Where(t => t.UserId == id).ExecuteDeleteAsync();
        return NoContent();
    }

    [HttpPost("{id:guid}/enable")]
    public async Task<IActionResult> Enable(Guid id)
    {
        AppUser user = await FindAsync(id);
        (await users.SetLockoutEndDateAsync(user, null)).ThrowIfFailed();
        return NoContent();
    }

    [HttpPost("{id:guid}/reset-password")]
    public async Task<IActionResult> ResetPassword(Guid id, PasswordRequest request)
    {
        AppUser user = await FindAsync(id);
        string resetToken = await users.GeneratePasswordResetTokenAsync(user);
        (await users.ResetPasswordAsync(user, resetToken, request.Password ?? "")).ThrowIfFailed(); // checks the rules first
        user.MustChangePassword = true;
        (await users.UpdateAsync(user)).ThrowIfFailed();
        await db.RefreshTokens.Where(t => t.UserId == id).ExecuteDeleteAsync();
        return NoContent();
    }

    private async Task<AppUser> FindAsync(Guid id) =>
        await users.FindByIdAsync(id.ToString()) ?? throw AppError.NotFound("No account with this id.");
}
```

- [ ] **Step 2: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then:

```bash
API=http://localhost:5250/api/v1
login() { curl -s -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}" $API/auth/login | sed -E 's/.*"accessToken":"([^"]+)".*/\1/'; }
L=$(login leader@wassal.test Leader1234)
json() { curl -s -w " %{http_code}\n" -H "Authorization: Bearer $1" -H 'Content-Type: application/json' -X "$2" "$API$3" ${4:+-d "$4"}; }

json $L POST /users '{"name":"Rider One","email":"rider1@wassal.test","role":"Rider","password":"Start1234"}'
json $L POST /users '{"name":"Rider Two","email":"rider2@wassal.test","role":"Rider","password":"Start1234"}'
json $L POST /users '{"name":"Rider One","email":"rider1@wassal.test","role":"Rider","password":"Start1234"}'
json $L POST /users '{"name":"Weak","email":"weak@wassal.test","role":"Rider","password":"weak"}'
json $L GET /users
for n in 1 2; do
  R=$(login rider$n@wassal.test Start1234)
  json $R POST /auth/change-password '{"currentPassword":"Start1234","newPassword":"Rider1234"}' | grep -o '"mustChangePassword":false'
done
R2ID=$(json $L GET /users | grep -o '"id":"[^"]*","name":"Rider Two"' | cut -d'"' -f4)
json $L POST /users/$R2ID/disable
curl -s -w " %{http_code}\n" -H 'Content-Type: application/json' -d '{"email":"rider2@wassal.test","password":"Rider1234"}' $API/auth/login
json $L POST /users/$R2ID/enable
R1=$(login rider1@wassal.test Rider1234)
json $R1 GET /users
```

Expected:
1. Two `201` lines with the new users, `"active":true`.
2. `409` "An account with this email already exists."
3. `400` with Identity's password messages.
4. The list: `Test Leader` first, then `Rider One`, `Rider Two`, followed by ` 200`.
5. `"mustChangePassword":false` twice.
6. `204` (disable); `401` "This account is disabled. Contact your leader."; `204` (enable).
7. `403` (a rider cannot list accounts).

Local riders from now on: `rider1@wassal.test` and `rider2@wassal.test`, password `Rider1234`.

- [ ] **Step 3: Commit**

```bash
git add backend
git commit -m "Accounts: the leader creates, disables, enables and resets accounts"
```

---

### Task 7: Map, shortest route and cheapest network

**Files:**
- Create: `backend/Controllers/MapController.cs`

**Interfaces:**
- Consumes: `CityMap`, `Graph`, `MapData.Shop`.
- Produces: `GET /api/v1/map` (leader and rider) → `{places:[{id,name}], roads:[{from,to,km}], order, size, maxEdges, density, densityKind}`; `GET /map/route?from=&to=` (leader) → `{places:[int], distanceKm}`; `GET /map/network` (leader) → `{prim:{roads,totalKm}, kruskal:{roads,totalKm}}`.

- [ ] **Step 1: Create `backend/Controllers/MapController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/map")]
[Authorize]
public class MapController(CityMap city) : ControllerBase
{
    public record PlaceView(int Id, string Name);
    public record RoadView(int From, int To, int Km);
    public record MapView(List<PlaceView> Places, List<RoadView> Roads, int Order, int Size, int MaxEdges, double Density, string DensityKind);
    public record RouteView(List<int> Places, int DistanceKm);
    public record TreeView(List<RoadView> Roads, int TotalKm);
    public record NetworkView(TreeView Prim, TreeView Kruskal);

    /// <summary>The whole map with its order, size and density (lectures 4 and 6). The rider's trip page draws it too.</summary>
    [HttpGet]
    public MapView Get()
    {
        Graph g = city.Graph;
        return new MapView(
            g.Names.Select((name, id) => new PlaceView(id, name)).ToList(),
            g.Edges().Select(Road).ToList(),
            g.Order, g.Size, g.MaxEdges, g.Density, g.DensityKind);
    }

    /// <summary>Dijkstra between two areas.</summary>
    [HttpGet("route")]
    [Authorize(Roles = Roles.Leader)]
    public RouteView Route(int from, int to)
    {
        city.RequirePlace(from);
        city.RequirePlace(to);
        var (dist, prev) = city.Graph.ShortestPaths(from);
        if (!Graph.Reachable(dist[to])) throw AppError.Conflict("There is no road between these two areas.");
        return new RouteView(Graph.Route(prev, to), dist[to]);
    }

    /// <summary>The minimum spanning tree twice: Prim from the shop, and Kruskal.</summary>
    [HttpGet("network")]
    [Authorize(Roles = Roles.Leader)]
    public NetworkView Network() => new(Tree(city.Graph.Prim(MapData.Shop)), Tree(city.Graph.Kruskal()));

    private static TreeView Tree(List<Edge> roads) => new(roads.Select(Road).ToList(), roads.Sum(r => r.Km));

    private static RoadView Road(Edge edge) => new(edge.From, edge.To, edge.Km);
}
```

- [ ] **Step 2: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then (with `API`, `login` and `json` from Task 6):

```bash
L=$(login leader@wassal.test Leader1234); R1=$(login rider1@wassal.test Rider1234)
json $L GET /map | grep -o '"order":15,"size":22,"maxEdges":105,"density":0.209[0-9]*,"densityKind":"sparse"'
json $L GET "/map/route?from=0&to=13"
json $L GET /map/network | grep -o '"totalKm":76' | wc -l
json $L GET "/map/route?from=0&to=99"
json $R1 GET /map | tail -c 6
json $R1 GET /map/network
```

Expected:
1. `"order":15,"size":22,"maxEdges":105,"density":0.2095...,"densityKind":"sparse"`.
2. A route starting at `0` and ending at `13` with `"distanceKm":41`, then ` 200`.
3. `2` (Prim and Kruskal are both 76 km).
4. `400` "Unknown area."
5. ` 200` (a rider can read the map).
6. `403`.

- [ ] **Step 3: Commit**

```bash
git add backend
git commit -m "Map endpoints: the map and its density, Dijkstra route, Prim and Kruskal"
```

---

### Task 8: Customers

**Files:**
- Create: `backend/Controllers/CustomersController.cs`

**Interfaces:**
- Consumes: `AppDbContext`, `CityMap`, `Input`, `AppError`.
- Produces: `CustomersController.CustomerRequest(string? Name, string? Phone, int PlaceId, string? Address)` and `static (string Name, string Phone, int PlaceId, string Address) CustomersController.Validate(CustomerRequest, CityMap)` (used by Task 9); `GET /api/v1/customers?search=`, `GET /customers/by-phone?phone=`, `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}`; `CustomerView {id, name, phone, placeId, placeName, address, orderCount}`. Leader only.

- [ ] **Step 1: Create `backend/Controllers/CustomersController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/customers")]
[Authorize(Roles = Roles.Leader)]
public class CustomersController(AppDbContext db, CityMap city) : ControllerBase
{
    public record CustomerRequest(string? Name, string? Phone, int PlaceId, string? Address);
    public record CustomerView(int Id, string Name, string Phone, int PlaceId, string PlaceName, string Address, int OrderCount);

    /// <summary>Name contains the text, or phone starts with its digits. A to Z, at most 100.</summary>
    [HttpGet]
    public async Task<List<CustomerView>> List(string? search)
    {
        IQueryable<Customer> query = db.Customers;
        if (!string.IsNullOrWhiteSpace(search))
        {
            string text = search.Trim(), digits = Input.CleanPhone(text);
            query = digits.Length > 0
                ? query.Where(c => c.Name.Contains(text) || c.Phone.StartsWith(digits))
                : query.Where(c => c.Name.Contains(text));
        }
        return await ViewAsync(query.OrderBy(c => c.Name).Take(100));
    }

    /// <summary>The order form looks the customer up by mobile number.</summary>
    [HttpGet("by-phone")]
    public async Task<CustomerView> ByPhone(string? phone)
    {
        string digits = Input.Phone(phone);
        return (await ViewAsync(db.Customers.Where(c => c.Phone == digits))).SingleOrDefault()
            ?? throw AppError.NotFound("No customer with this mobile number.");
    }

    [HttpPost]
    public async Task<IActionResult> Create(CustomerRequest request)
    {
        var (name, phone, placeId, address) = Validate(request, city);
        if (await db.Customers.AnyAsync(c => c.Phone == phone))
            throw AppError.Conflict("A customer with this mobile number already exists.");

        var customer = new Customer { Name = name, Phone = phone, PlaceId = placeId, Address = address };
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        return Created($"/api/v1/customers/{customer.Id}", (await ViewAsync(db.Customers.Where(c => c.Id == customer.Id))).Single());
    }

    [HttpPut("{id:int}")]
    public async Task<CustomerView> Update(int id, CustomerRequest request)
    {
        Customer customer = await db.Customers.FindAsync(id) ?? throw AppError.NotFound("No customer with this id.");
        var (name, phone, placeId, address) = Validate(request, city);
        if (await db.Customers.AnyAsync(c => c.Phone == phone && c.Id != id))
            throw AppError.Conflict("Another customer has this mobile number.");

        customer.Name = name;
        customer.Phone = phone;
        customer.PlaceId = placeId;
        customer.Address = address; // old orders keep the address they were made with
        await db.SaveChangesAsync();
        return (await ViewAsync(db.Customers.Where(c => c.Id == id))).Single();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        Customer customer = await db.Customers.FindAsync(id) ?? throw AppError.NotFound("No customer with this id.");
        if (await db.Orders.AnyAsync(o => o.CustomerId == id))
            throw AppError.Conflict("This customer has orders, so he cannot be deleted.");
        db.Customers.Remove(customer);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>The customer input limits; the order form uses them for a new customer too.</summary>
    public static (string Name, string Phone, int PlaceId, string Address) Validate(CustomerRequest request, CityMap city) => (
        Input.Text(request.Name, "Name", 2, 60),
        Input.Phone(request.Phone),
        city.RequirePlace(request.PlaceId),
        Input.Text(request.Address, "Address", 3, 200));

    private async Task<List<CustomerView>> ViewAsync(IQueryable<Customer> query) =>
        (await query
            .Select(c => new { c.Id, c.Name, c.Phone, c.PlaceId, c.Address, Orders = db.Orders.Count(o => o.CustomerId == c.Id) })
            .ToListAsync())
        .Select(c => new CustomerView(c.Id, c.Name, c.Phone, c.PlaceId, city.NameOf(c.PlaceId), c.Address, c.Orders))
        .ToList();
}
```

- [ ] **Step 2: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then:

```bash
L=$(login leader@wassal.test Leader1234)
json $L GET "/customers?search=mona"
json $L GET "/customers?search=0100000000"
json $L GET "/customers/by-phone?phone=010%2000000003"
json $L POST /customers '{"name":"Laila Fathy","phone":"0122-555-0101","placeId":3,"address":"Street 5, Building 7"}'
json $L POST /customers '{"name":"Copy","phone":"01225550101","placeId":3,"address":"Street 5"}'
json $L POST /customers '{"name":"L","phone":"12","placeId":30,"address":""}'
NEW=$(json $L GET "/customers/by-phone?phone=01225550101" | grep -o '"id":[0-9]*' | cut -d: -f2)
json $L PUT /customers/$NEW '{"name":"Laila Fathy","phone":"01225550101","placeId":4,"address":"Street 6"}'
json $L DELETE /customers/1
json $L DELETE /customers/$NEW
```

Expected:
1. One customer, `Mona Ali`, `"placeName":"Sakkala"`, `"orderCount":1`, ` 200`.
2. All 7 demo customers, A to Z.
3. `Sara Mahmoud` (the phone was cleaned), ` 200`.
4. `201` with `"phone":"01225550101"`, `"placeName":"El Kawther"`, `"orderCount":0`.
5. `409` "A customer with this mobile number already exists."
6. `400` "Name must be 2 to 60 characters."
7. ` 200` with `"placeName":"El Mamsha"`.
8. `409` "This customer has orders, so he cannot be deleted."
9. `204`.

- [ ] **Step 3: Commit**

```bash
git add backend
git commit -m "Customers: search by name or mobile, add, edit, delete when there are no orders"
```

---

### Task 9: Orders

**Files:**
- Create: `backend/OrderView.cs`, `backend/Controllers/OrdersController.cs`

**Interfaces:**
- Consumes: `Order` rules (Task 3), `CityMap`, `CustomersController.CustomerRequest` and `CustomersController.Validate` (Task 8), `UserManager<AppUser>`, `EgyptTime`, `Input`.
- Produces: `record OrderView(...)` with `OrderView.From(Order, CityMap)` and `OrderView.Query(AppDbContext)` (includes `Customer` and `Rider`); `record CustomerRef(int Id, string Name, string Phone)`, `record PersonRef(Guid Id, string Name)`, `record AmountRequest(int CollectedAmount)` (used by Task 10); endpoints of design section 4.5. Leader only.

- [ ] **Step 1: Create `backend/OrderView.cs`**

```csharp
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal;

public record CustomerRef(int Id, string Name, string Phone);
public record PersonRef(Guid Id, string Name);
public record AmountRequest(int CollectedAmount);

/// <summary>An order as every answer shows it (design section 4.5).</summary>
public record OrderView(
    int Id, DateTime CreatedAt, OrderStatus Status, CustomerRef Customer,
    int PlaceId, string PlaceName, string Address, string Description,
    int Price, int DeliveryFee, int Total, int DistanceKm, bool Prepaid,
    PersonRef? Rider, int? CollectedAmount, DateTime? DeliveredAt, DateTime? CancelledAt,
    string? NotDeliveredReason, int? TripStop)
{
    public static OrderView From(Order o, CityMap city) => new(
        o.Id, o.CreatedAt, o.Status, new CustomerRef(o.Customer.Id, o.Customer.Name, o.Customer.Phone),
        o.PlaceId, city.NameOf(o.PlaceId), o.Address, o.Description,
        o.Price, o.DeliveryFee, o.Total, o.DistanceKm, o.Prepaid,
        o.Rider is null ? null : new PersonRef(o.Rider.Id, o.Rider.FullName),
        o.CollectedAmount, o.DeliveredAt, o.CancelledAt, o.NotDeliveredReason, o.TripStop);

    /// <summary>Orders with what a view needs loaded.</summary>
    public static IQueryable<Order> Query(AppDbContext db) => db.Orders.Include(o => o.Customer).Include(o => o.Rider);
}
```

- [ ] **Step 2: Create `backend/Controllers/OrdersController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/orders")]
[Authorize(Roles = Roles.Leader)]
public class OrdersController(AppDbContext db, CityMap city, UserManager<AppUser> users) : ControllerBase
{
    public record CreateOrderRequest(
        int? CustomerId, CustomersController.CustomerRequest? NewCustomer, int? PlaceId, string? Address,
        string? Description, int Price, int? DeliveryFee, bool Prepaid);
    public record UpdateOrderRequest(int PlaceId, string? Address, string? Description, int Price, int? DeliveryFee, bool Prepaid);
    public record AssignRequest(List<int>? OrderIds, Guid RiderId);
    public record QuoteView(int DistanceKm, int DeliveryFee);

    /// <summary>Orders created on one Cairo day (today by default), newest first.</summary>
    [HttpGet]
    public async Task<List<OrderView>> List(string? date, OrderStatus? status, Guid? riderId)
    {
        var (from, to) = EgyptTime.UtcRange(Input.Day(date, EgyptTime.Today()));
        IQueryable<Order> query = OrderView.Query(db).Where(o => o.CreatedAt >= from && o.CreatedAt < to);
        if (riderId is not null) query = query.Where(o => o.RiderId == riderId);
        List<Order> orders = await query.OrderByDescending(o => o.Id).ToListAsync();
        return orders
            .Where(o => status is null || o.Status == status) // status is worked out, so it is filtered here
            .Select(o => OrderView.From(o, city))
            .ToList();
    }

    /// <summary>Every order not yet delivered or cancelled, whatever its day: the assign page.</summary>
    [HttpGet("open")]
    public async Task<List<OrderView>> Open()
    {
        List<Order> orders = await OrderView.Query(db).Where(o => o.DeliveredAt == null && o.CancelledAt == null).ToListAsync();
        return orders
            .OrderBy(o => city.NameOf(o.PlaceId)).ThenBy(o => o.CreatedAt)
            .Select(o => OrderView.From(o, city))
            .ToList();
    }

    [HttpGet("quote")]
    public QuoteView Quote(int placeId)
    {
        var (km, fee) = city.Quote(placeId);
        return new QuoteView(km, fee);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderRequest request)
    {
        Customer customer;
        if (request.CustomerId is int customerId)
        {
            customer = await db.Customers.FindAsync(customerId) ?? throw AppError.NotFound("No customer with this id.");
        }
        else if (request.NewCustomer is { } input)
        {
            var (name, phone, placeId, address) = CustomersController.Validate(input, city);
            if (await db.Customers.AnyAsync(c => c.Phone == phone))
                throw AppError.Conflict("A customer with this mobile number already exists.");
            customer = new Customer { Name = name, Phone = phone, PlaceId = placeId, Address = address };
        }
        else
        {
            throw AppError.BadRequest("Choose a customer or enter a new one.");
        }

        int place = request.PlaceId ?? customer.PlaceId;
        var (km, fee) = city.Quote(place);
        var order = new Order
        {
            Customer = customer, // a new customer is saved together with his order
            PlaceId = place,
            Address = Input.Text(request.Address ?? customer.Address, "Address", 3, 200),
            Description = Input.Text(request.Description, "Description", 1, 200),
            Price = Input.Number(request.Price, "Price", 0, 100_000),
            DistanceKm = km,
            DeliveryFee = request.DeliveryFee is int given ? Input.Number(given, "Delivery fee", 0, 10_000) : fee,
            Prepaid = request.Prepaid,
            CreatedAt = DateTime.UtcNow,
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return Created($"/api/v1/orders/{order.Id}", OrderView.From(order, city));
    }

    [HttpPut("{id:int}")]
    public async Task<OrderView> Update(int id, UpdateOrderRequest request)
    {
        Order order = await LoadAsync(id);
        var (km, fee) = city.Quote(request.PlaceId);
        order.Edit(request.PlaceId, km,
            Input.Text(request.Address, "Address", 3, 200),
            Input.Text(request.Description, "Description", 1, 200),
            Input.Number(request.Price, "Price", 0, 100_000),
            request.DeliveryFee is int given ? Input.Number(given, "Delivery fee", 0, 10_000) : fee,
            request.Prepaid);
        await db.SaveChangesAsync();
        return OrderView.From(order, city);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        Order order = await LoadAsync(id);
        order.CheckDeletable();
        db.Orders.Remove(order);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>All or nothing: if one order cannot be assigned, none is.</summary>
    [HttpPost("assign")]
    public async Task<IActionResult> Assign(AssignRequest request)
    {
        List<int> ids = (request.OrderIds ?? []).Distinct().ToList();
        if (ids.Count is < 1 or > 50) throw AppError.BadRequest("Choose 1 to 50 orders.");

        AppUser? rider = await users.FindByIdAsync(request.RiderId.ToString());
        if (rider is null || !await users.IsInRoleAsync(rider, Roles.Rider) || await users.IsLockedOutAsync(rider))
            throw AppError.BadRequest("Choose an active rider.");

        List<Order> orders = await db.Orders.Where(o => ids.Contains(o.Id)).ToListAsync();
        if (orders.Count != ids.Count) throw AppError.NotFound("Some of these orders do not exist.");
        foreach (Order order in orders) order.Assign(rider.Id); // throws before anything is saved
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<OrderView> Cancel(int id) => await ChangeAsync(id, o => o.Cancel(DateTime.UtcNow));

    [HttpPost("{id:int}/undeliver")]
    public async Task<OrderView> Undeliver(int id) => await ChangeAsync(id, o => o.Undeliver());

    [HttpPut("{id:int}/amount")]
    public async Task<OrderView> FixAmount(int id, AmountRequest request) =>
        await ChangeAsync(id, o => o.FixAmount(Input.Number(request.CollectedAmount, "Collected amount", 0, 200_000)));

    private async Task<OrderView> ChangeAsync(int id, Action<Order> change)
    {
        Order order = await LoadAsync(id);
        change(order);
        await db.SaveChangesAsync();
        return OrderView.From(order, city);
    }

    private async Task<Order> LoadAsync(int id) =>
        await OrderView.Query(db).SingleOrDefaultAsync(o => o.Id == id) ?? throw AppError.NotFound("No order with this number.");
}
```

- [ ] **Step 3: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then:

```bash
L=$(login leader@wassal.test Leader1234)
R1ID=$(json $L GET /users | grep -o '"id":"[^"]*","name":"Rider One"' | cut -d'"' -f4)
json $L GET "/orders/quote?placeId=13"
json $L POST /orders '{"customerId":2,"description":"Cough syrup","price":45,"prepaid":false}'
json $L POST /orders '{"newCustomer":{"name":"Omar Said","phone":"01099998888","placeId":12,"address":"Villa 4"},"description":"Fish dinner","price":380,"prepaid":true}'
json $L POST /orders '{"newCustomer":{"name":"Omar Copy","phone":"01099998888","placeId":12,"address":"Villa 4"},"description":"x","price":1,"prepaid":false}'
json $L POST /orders '{"description":"No customer","price":1,"prepaid":false}'
json $L GET /orders/open | grep -o '"id":[0-9]*,"createdAt"' | wc -l
OPEN=$(json $L GET /orders/open | grep -o '"id":[0-9]*,"createdAt"' | head -2 | grep -o '[0-9]*' | paste -sd,)
json $L POST /orders/assign "{\"orderIds\":[$OPEN],\"riderId\":\"$R1ID\"}"
FIRST=${OPEN%%,*}
json $L PUT /orders/$FIRST '{"placeId":1,"address":"Street 1","description":"Changed","price":99,"deliveryFee":0,"prepaid":false}'
json $L POST /orders/$FIRST/cancel
json $L POST /orders/$FIRST/cancel
json $L DELETE /orders/$FIRST
json $L GET "/orders?status=WithRider" | grep -o '"status":"WithRider"' | wc -l
```

Expected:
1. `{"distanceKm":41,"deliveryFee":97} 200`.
2. `201`, `"customer":{"id":2,"name":"Mona Ali",...}`, `"placeName":"Sakkala"`, `"status":"New"`.
3. `201`, `"prepaid":true`, `"placeName":"Sahl Hasheesh"`, `"distanceKm":29`, `"deliveryFee":73`.
4. `409` "A customer with this mobile number already exists."
5. `400` "Choose a customer or enter a new one."
6. `9` (7 demo orders and the 2 new ones).
7. `204` (assigned).
8. ` 200` with `"price":99`, `"deliveryFee":0`, `"status":"WithRider"`.
9. ` 200` with `"status":"Cancelled"`, then `409` "Order ... is cancelled, so it cannot be cancelled."
10. `204` (a cancelled order may be deleted).
11. `1` (the other assigned order). `GET /orders` lists the orders created on one Cairo day; if the demo data was seeded on an earlier day, add `&date=` with that day (YYYY-MM-DD).

- [ ] **Step 4: Commit**

```bash
git add backend
git commit -m "Orders: quote, create with a new customer, edit, delete, assign, cancel, the leader's fixes"
```

---

### Task 10: The rider's orders, trip and history

**Files:**
- Create: `backend/Controllers/MyController.cs`

**Interfaces:**
- Consumes: `OrderView`, `AmountRequest` (Task 9), `TripPlanner.Plan` and `TripPlanner.Legs` (Task 2), `Order` rules, `Trip`, `EgyptTime`, `ClaimsPrincipal.Id()`.
- Produces: `GET /api/v1/my/trip` and `POST /my/trip` → `{trip: {id, startedAt, stops:[{number, placeId, placeName, done, orders}], legs:[{from, to, places, km}], totalKm} | null, waiting: [OrderView]}`; `POST /my/orders/{id}/deliver {collectedAmount}` → `OrderView`; `POST /my/orders/{id}/not-delivered {reason}` → 204; `GET /my/history` → `[{date, orders, collected}]`. Rider only.

- [ ] **Step 1: Create `backend/Controllers/MyController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

/// <summary>
/// The rider's own orders. Every query filters on the logged-in rider, so another rider's
/// order answers 404, never 403, and gives nothing away.
/// </summary>
[ApiController]
[Route("api/v1/my")]
[Authorize(Roles = Roles.Rider)]
public class MyController(AppDbContext db, CityMap city) : ControllerBase
{
    public record ReasonRequest(string? Reason);
    public record StopView(int Number, int PlaceId, string PlaceName, bool Done, List<OrderView> Orders);
    public record LegView(int From, int To, List<int> Places, int Km);
    public record TripView(int Id, DateTime StartedAt, List<StopView> Stops, List<LegView> Legs, int TotalKm);
    public record MyTripView(TripView? Trip, List<OrderView> Waiting);
    public record HistoryDay(DateOnly Date, List<OrderView> Orders, int Collected);

    [HttpGet("trip")]
    public async Task<MyTripView> GetTrip() => await BuildAsync(User.Id());

    /// <summary>
    /// "Start trip", pressed at the shop: every order he still has is planned (Dijkstra, Prim,
    /// preorder walk) and the stop numbers are saved, so the order never changes while he is out.
    /// </summary>
    [HttpPost("trip")]
    public async Task<MyTripView> StartTrip()
    {
        Guid me = User.Id();
        List<Order> open = await db.Orders.Where(o => o.RiderId == me && o.DeliveredAt == null && o.CancelledAt == null).ToListAsync();
        if (open.Count == 0) throw AppError.Conflict("You have no orders to deliver.");

        TripPlan plan = TripPlanner.Plan(city.Graph, MapData.Shop, open.Select(o => o.PlaceId));
        var trip = new Trip { RiderId = me, StartedAt = DateTime.UtcNow };
        db.Trips.Add(trip);
        await db.SaveChangesAsync(); // gives the trip its id

        foreach (Order order in open) // orders still out from an older trip move into this one
        {
            order.TripId = trip.Id;
            order.TripStop = order.PlaceId == MapData.Shop ? 0 : plan.Stops.IndexOf(order.PlaceId) + 1; // stop 0: the shop's own area, first
        }
        await db.SaveChangesAsync();
        return await BuildAsync(me);
    }

    [HttpPost("orders/{id:int}/deliver")]
    public async Task<OrderView> Deliver(int id, AmountRequest request)
    {
        Order order = await MineAsync(id);
        order.Deliver(Input.Number(request.CollectedAmount, "Collected amount", 0, 200_000), DateTime.UtcNow);
        await db.SaveChangesAsync();
        return OrderView.From(order, city);
    }

    [HttpPost("orders/{id:int}/not-delivered")]
    public async Task<IActionResult> NotDelivered(int id, ReasonRequest request)
    {
        Order order = await MineAsync(id);
        order.SendBack(Input.Text(request.Reason, "Reason", 3, 200));
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Everything he delivered, by Cairo day, newest first.</summary>
    [HttpGet("history")]
    public async Task<List<HistoryDay>> History()
    {
        Guid me = User.Id();
        // ponytail: returns every delivery; fine for a few thousand per rider, page it by month if it grows.
        List<Order> delivered = await OrderView.Query(db)
            .Where(o => o.RiderId == me && o.DeliveredAt != null)
            .OrderByDescending(o => o.DeliveredAt)
            .ToListAsync();
        return delivered
            .GroupBy(o => EgyptTime.DayOf(o.DeliveredAt!.Value))
            .Select(day => new HistoryDay(day.Key, day.Select(o => OrderView.From(o, city)).ToList(), day.Sum(o => o.CollectedAmount ?? 0)))
            .ToList();
    }

    private async Task<MyTripView> BuildAsync(Guid me)
    {
        List<Order> open = await OrderView.Query(db)
            .Where(o => o.RiderId == me && o.DeliveredAt == null && o.CancelledAt == null)
            .OrderBy(o => o.Id)
            .ToListAsync();
        Trip? latest = await db.Trips.Where(t => t.RiderId == me).OrderByDescending(t => t.Id).FirstOrDefaultAsync();

        // His latest trip counts while it still has an order to deliver.
        TripView? trip = null;
        if (latest is not null && open.Any(o => o.TripId == latest.Id))
        {
            List<Order> inTrip = await OrderView.Query(db)
                .Where(o => o.TripId == latest.Id && o.RiderId == me && o.CancelledAt == null)
                .ToListAsync(); // delivered ones stay, marked done, so the stop numbers never move
            List<StopView> stops = inTrip
                .GroupBy(o => o.TripStop!.Value)
                .OrderBy(stop => stop.Key)
                .Select(stop => new StopView(
                    stop.Key, stop.First().PlaceId, city.NameOf(stop.First().PlaceId),
                    stop.All(o => o.Status == OrderStatus.Delivered),
                    stop.OrderBy(o => o.Id).Select(o => OrderView.From(o, city)).ToList()))
                .ToList();
            List<TripLeg> legs = TripPlanner.Legs(city.Graph, MapData.Shop,
                stops.Where(s => s.PlaceId != MapData.Shop).Select(s => s.PlaceId).ToList());
            trip = new TripView(latest.Id, latest.StartedAt, stops,
                legs.Select(l => new LegView(l.From, l.To, l.Places, l.Km)).ToList(), legs.Sum(l => l.Km));
        }

        List<OrderView> waiting = open
            .Where(o => trip is null || o.TripId != trip.Id)
            .Select(o => OrderView.From(o, city))
            .ToList();
        return new MyTripView(trip, waiting);
    }

    private async Task<Order> MineAsync(int id)
    {
        Guid me = User.Id();
        return await OrderView.Query(db).SingleOrDefaultAsync(o => o.Id == id && o.RiderId == me)
            ?? throw AppError.NotFound("No order with this number.");
    }
}
```

- [ ] **Step 2: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then:

```bash
L=$(login leader@wassal.test Leader1234); R1=$(login rider1@wassal.test Rider1234); R2=$(login rider2@wassal.test Rider1234)
R1ID=$(json $L GET /users | grep -o '"id":"[^"]*","name":"Rider One"' | cut -d'"' -f4)
IDS=$(json $L GET /orders/open | grep -o '"id":[0-9]*,"createdAt"[^}]*"status":"New"' | grep -o '^"id":[0-9]*' | cut -d: -f2 | head -3 | paste -sd,)
json $L POST /orders/assign "{\"orderIds\":[$IDS],\"riderId\":\"$R1ID\"}"
json $R1 GET /my/trip | grep -o '"trip":null'
json $R1 POST /my/trip | grep -o '"number":[0-9]*' | paste -sd' '
ONE=${IDS%%,*}
json $R2 POST /my/orders/$ONE/deliver '{"collectedAmount":10}'
json $R1 POST /my/orders/$ONE/deliver '{"collectedAmount":150}' | grep -o '"status":"Delivered"'
json $R1 GET /my/trip | grep -o '"done":true' | head -1
TWO=$(echo $IDS | cut -d, -f2)
json $R1 POST /my/orders/$TWO/not-delivered '{"reason":"Customer not home"}'
json $L GET /orders/open | grep -o "\"id\":$TWO,[^}]*" | grep -o '"status":"New"'
json $R1 GET /my/history | grep -o '"collected":[0-9]*' | head -1
json $L GET /my/trip
```

Expected:
1. `204` (three orders assigned to Rider One).
2. `"trip":null` (he has orders, but no trip yet).
3. The stop numbers in order, for example `"number":1 "number":2 "number":3` (two orders in one area share a number).
4. `404` "No order with this number." (Rider Two on Rider One's order).
5. `"status":"Delivered"`, then `"done":true` (the stop stays in the trip, marked done).
6. `204`, then `"status":"New"` (the leader sees it waiting again).
7. A `"collected"` total that includes 150 (plus any earlier deliveries of the day).
8. `403` (a leader has no rider endpoints).

- [ ] **Step 3: Commit**

```bash
git add backend
git commit -m "Rider endpoints: start a fixed trip, deliver, send back with a reason, history"
```

---

### Task 11: Reports

**Files:**
- Create: `backend/Controllers/ReportsController.cs`

**Interfaces:**
- Consumes: `AppDbContext`, `UserManager<AppUser>`, `EgyptTime`, `Input`.
- Produces: `GET /api/v1/reports/today` → `{waiting, sentBack, withRiders, deliveredToday, riders:[{id, name, inHand, delivered, collected}]}`; `GET /reports/riders?date=` → `[{id, name, delivered, collected}]`; `GET /reports/daily-sales?from=&to=` → `[{date, orders, sales}]`, oldest day first. Leader only.

- [ ] **Step 1: Create `backend/Controllers/ReportsController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = Roles.Leader)]
public class ReportsController(AppDbContext db, UserManager<AppUser> users) : ControllerBase
{
    public record RiderToday(Guid Id, string Name, int InHand, int Delivered, int Collected);
    public record TodayView(int Waiting, int SentBack, int WithRiders, int DeliveredToday, List<RiderToday> Riders);
    public record RiderDay(Guid Id, string Name, int Delivered, int Collected);
    public record SalesDay(DateOnly Date, int Orders, int Sales);

    /// <summary>The leader's first page: what is waiting, what is out, and each active rider's day.</summary>
    [HttpGet("today")]
    public async Task<TodayView> Today()
    {
        var (from, to) = EgyptTime.UtcRange(EgyptTime.Today());
        var open = await db.Orders.Where(o => o.DeliveredAt == null && o.CancelledAt == null)
            .Select(o => new { o.RiderId, o.NotDeliveredReason }).ToListAsync();
        var delivered = await db.Orders.Where(o => o.DeliveredAt >= from && o.DeliveredAt < to)
            .Select(o => new { o.RiderId, o.CollectedAmount }).ToListAsync();

        DateTimeOffset now = DateTimeOffset.UtcNow;
        IEnumerable<AppUser> riders = (await users.GetUsersInRoleAsync(Roles.Rider))
            .Where(u => !(u.LockoutEnd > now))
            .OrderBy(u => u.FullName);

        return new TodayView(
            open.Count(o => o.RiderId == null),
            open.Count(o => o.RiderId == null && o.NotDeliveredReason != null),
            open.Count(o => o.RiderId != null),
            delivered.Count,
            riders.Select(r => new RiderToday(
                r.Id, r.FullName,
                open.Count(o => o.RiderId == r.Id),
                delivered.Count(d => d.RiderId == r.Id),
                delivered.Where(d => d.RiderId == r.Id).Sum(d => d.CollectedAmount ?? 0))).ToList());
    }

    /// <summary>Each rider's deliveries and money on one Cairo day, disabled riders included.</summary>
    [HttpGet("riders")]
    public async Task<List<RiderDay>> Riders(string? date)
    {
        var (from, to) = EgyptTime.UtcRange(Input.Day(date, EgyptTime.Today()));
        var delivered = await db.Orders.Where(o => o.DeliveredAt >= from && o.DeliveredAt < to && o.RiderId != null)
            .Select(o => new { RiderId = o.RiderId!.Value, o.CollectedAmount }).ToListAsync();
        List<Guid> ids = delivered.Select(d => d.RiderId).Distinct().ToList();
        Dictionary<Guid, string> names = await db.Users.Where(u => ids.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.FullName);

        return delivered
            .GroupBy(d => d.RiderId)
            .Select(g => new RiderDay(g.Key, names[g.Key], g.Count(), g.Sum(d => d.CollectedAmount ?? 0)))
            .OrderBy(r => r.Name)
            .ToList();
    }

    /// <summary>Orders delivered per day and their value (price + fee, prepaid included). Default: the last 30 days.</summary>
    [HttpGet("daily-sales")]
    public async Task<List<SalesDay>> DailySales(string? from, string? to)
    {
        DateOnly last = Input.Day(to, EgyptTime.Today());
        DateOnly first = Input.Day(from, last.AddDays(-29));
        if (first > last) throw AppError.BadRequest("The start date must not be after the end date.");
        if (last.DayNumber - first.DayNumber + 1 > 366) throw AppError.BadRequest("Choose at most 366 days.");

        DateTime start = EgyptTime.UtcRange(first).From, end = EgyptTime.UtcRange(last).To;
        var rows = await db.Orders.Where(o => o.DeliveredAt >= start && o.DeliveredAt < end)
            .Select(o => new { DeliveredAt = o.DeliveredAt!.Value, o.Price, o.DeliveryFee }).ToListAsync();
        var byDay = rows
            .GroupBy(r => EgyptTime.DayOf(r.DeliveredAt))
            .ToDictionary(g => g.Key, g => new SalesDay(g.Key, g.Count(), g.Sum(r => r.Price + r.DeliveryFee)));

        var days = new List<SalesDay>();
        for (DateOnly day = first; day <= last; day = day.AddDays(1))
            days.Add(byDay.TryGetValue(day, out SalesDay? sales) ? sales : new SalesDay(day, 0, 0));
        return days;
    }
}
```

- [ ] **Step 2: Build, restart the API, and check**

```bash
dotnet build backend
```

Expected: `0 Warning(s)`, `0 Error(s)`. Restart the API, then:

```bash
L=$(login leader@wassal.test Leader1234)
json $L GET /reports/today
json $L GET /reports/riders
json $L GET /reports/daily-sales | grep -o '"date"' | wc -l
json $L GET "/reports/daily-sales?from=2026-12-10&to=2026-12-01"
json $L GET "/reports/daily-sales?from=2025-01-01&to=2026-12-31"
json $L GET "/reports/riders?date=07-12-2026"
```

Expected:
1. ` 200` with `waiting`, `sentBack` (at least 1, from Task 10), `withRiders`, `deliveredToday` (at least 1), and `Rider One` and `Rider Two` in `riders`.
2. `Rider One` with his deliveries and collected total for today, ` 200`.
3. `30`.
4. `400` "The start date must not be after the end date."
5. `400` "Choose at most 366 days."
6. `400` "Dates are written YYYY-MM-DD."

- [ ] **Step 3: Commit**

```bash
git add backend
git commit -m "Reports: the leader's day, rider money by day, daily sales"
```

---

### Task 12: End-to-end API check

**Files:**
- Create: `backend/api-check.ps1`

**Interfaces:**
- Consumes: every endpoint above, on a running API.
- Produces: one script that re-checks the money and security paths whenever the backend changes. It creates two riders, a customer and three orders on every run, so it belongs on the local database, not the live one.

- [ ] **Step 1: Create `backend/api-check.ps1`**

```powershell
# End-to-end check of the Wassal API against a running server (dotnet run --project backend).
# Covers the money and security paths. Each run adds two riders, a customer and three orders,
# so run it on the local database only.
# Usage: powershell -ExecutionPolicy Bypass -File backend/api-check.ps1 -LeaderEmail leader@wassal.test -LeaderPassword Leader1234
param(
    [Parameter(Mandatory = $true)] [string] $LeaderEmail,
    [Parameter(Mandatory = $true)] [string] $LeaderPassword,
    [string] $Base = 'http://localhost:5250'
)
$ErrorActionPreference = 'Stop'
$api = "$Base/api/v1"

function Call([string] $Method, [string] $Path, [string] $Token, $Body) {
    $headers = @{}
    if ($Token) { $headers['Authorization'] = "Bearer $Token" }
    $json = $null
    if ($null -ne $Body) { $json = ConvertTo-Json $Body -Depth 6 -Compress }
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Method $Method -Uri "$api$Path" -Headers $headers -ContentType 'application/json' -Body $json
        $status = [int] $response.StatusCode
        $content = $response.Content
    } catch [System.Net.WebException] {
        if (-not $_.Exception.Response) { throw }
        $status = [int] $_.Exception.Response.StatusCode
        $content = (New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd()
    }
    $parsed = $null
    if ($content) { $parsed = ConvertFrom-Json $content }
    return [pscustomobject] @{ Status = $status; Body = $parsed }
}

function Expect([bool] $Ok, [string] $What) {
    if (-not $Ok) { throw "FAILED: $What" }
    Write-Host "ok  $What"
}

function Login([string] $Email, [string] $Password) {
    $r = Call POST '/auth/login' $null @{ email = $Email; password = $Password }
    Expect ($r.Status -eq 200) "login $Email"
    return $r.Body.accessToken
}

$run = Get-Random -Minimum 1000000 -Maximum 9999999

# 1. The leader
$leader = Login $LeaderEmail $LeaderPassword
$me = (Call GET '/auth/me' $leader).Body
Expect ($me.role -eq 'Leader' -and -not $me.mustChangePassword) 'the leader is logged in and has changed his first password'

# 2. Two new riders: until they change the first password, everything else is refused
$riders = @()
foreach ($n in 1, 2) {
    $email = "check$run-$n@wassal.test"
    $r = Call POST '/users' $leader @{ name = "Check Rider $n"; email = $email; role = 'Rider'; password = 'Start1234' }
    Expect ($r.Status -eq 201) "the leader creates rider $n"
    $first = Login $email 'Start1234'
    Expect ((Call GET '/my/trip' $first).Status -eq 403) "rider $n is refused everything until he changes his password"
    $r = Call POST '/auth/change-password' $first @{ currentPassword = 'Start1234'; newPassword = 'Rider1234' }
    Expect ($r.Status -eq 200 -and -not $r.Body.user.mustChangePassword) "rider $n changes his password"
    $riders += [pscustomobject] @{ Id = $r.Body.user.id; Email = $email; Token = $r.Body.accessToken }
}
$r1 = $riders[0]
$r2 = $riders[1]
Expect ((Call GET '/orders/open' $r1.Token).Status -eq 403) 'a rider cannot open the leader''s orders'

# 3. Orders
$quote = (Call GET '/orders/quote?placeId=13' $leader).Body
Expect ($quote.distanceKm -eq 41 -and $quote.deliveryFee -eq 97) 'Makadi: 41 km from the shop, fee 15 + 2 x 41 = 97'

$phone = "0109$run"
$r = Call POST '/orders' $leader @{ newCustomer = @{ name = "Check Customer $run"; phone = $phone; placeId = 13; address = 'Street 1, Building 2' }; description = 'Check order'; price = 100; prepaid = $false }
Expect ($r.Status -eq 201 -and $r.Body.total -eq 197 -and $r.Body.status -eq 'New') 'a new customer and his order are saved together, total 197'
$cash = $r.Body
$customerId = $cash.customer.id
$r = Call POST '/orders' $leader @{ newCustomer = @{ name = 'Someone Else'; phone = $phone; placeId = 2; address = 'Street 9' }; description = 'Copy'; price = 10; prepaid = $false }
Expect ($r.Status -eq 409) 'a second customer with the same mobile number is refused'
$prepaid = (Call POST '/orders' $leader @{ customerId = $customerId; placeId = 2; description = 'Paid by InstaPay'; price = 50; prepaid = $true }).Body
$atShop = (Call POST '/orders' $leader @{ customerId = $customerId; placeId = 0; description = 'Next door'; price = 10; deliveryFee = 0; prepaid = $false }).Body
Expect ($atShop.deliveryFee -eq 0) 'the leader can set the fee, here 0 for free delivery'

# 4. Assigning, and the trip
$ids = @($cash.id, $prepaid.id, $atShop.id)
Expect ((Call POST '/orders/assign' $leader @{ orderIds = $ids; riderId = $r1.Id }).Status -eq 204) 'three orders assigned to rider 1'
Expect ((Call POST "/my/orders/$($cash.id)/deliver" $r2.Token @{ collectedAmount = 197 }).Status -eq 404) 'rider 2 gets 404 on rider 1''s order'
$trip = (Call GET '/my/trip' $r1.Token).Body
Expect ($null -eq $trip.trip -and $trip.waiting.Count -eq 3) 'before starting: no trip, three waiting orders'
$trip = (Call POST '/my/trip' $r1.Token).Body
Expect ($trip.trip.stops.Count -eq 3 -and $trip.trip.stops[0].number -eq 0 -and $trip.trip.legs.Count -eq 3 -and $trip.waiting.Count -eq 0) 'trip started: stop 0 in the shop''s area, then two areas, three legs'

# 5. Delivering
$r = Call POST "/my/orders/$($cash.id)/deliver" $r1.Token @{ collectedAmount = 197 }
Expect ($r.Status -eq 200 -and $r.Body.status -eq 'Delivered' -and $r.Body.collectedAmount -eq 197) 'cash order delivered, 197 collected'
$r = Call POST "/my/orders/$($prepaid.id)/deliver" $r1.Token @{ collectedAmount = 50 }
Expect ($r.Body.collectedAmount -eq 0) 'a prepaid order stores 0 collected, whatever the rider typed'
Expect ((Call POST "/my/orders/$($atShop.id)/not-delivered" $r1.Token @{ reason = 'x' }).Status -eq 400) 'a one-letter reason is refused'
Expect ((Call POST "/my/orders/$($atShop.id)/not-delivered" $r1.Token @{ reason = 'Customer not home' }).Status -eq 204) 'the rider sends one order back with a reason'
$back = (Call GET '/orders/open' $leader).Body | Where-Object { $_.id -eq $atShop.id }
Expect ($back.status -eq 'New' -and $back.notDeliveredReason -eq 'Customer not home' -and $null -eq $back.rider) 'the leader sees it waiting again, with the reason'
Expect ($null -eq (Call GET '/my/trip' $r1.Token).Body.trip) 'with nothing left to deliver, the trip is over'

# 6. Money
$row = (Call GET '/reports/today' $leader).Body.riders | Where-Object { $_.id -eq $r1.Id }
Expect ($row.delivered -eq 2 -and $row.collected -eq 197 -and $row.inHand -eq 0) 'today: rider 1 delivered 2 and collected 197'
$day = (Call GET '/reports/riders' $leader).Body | Where-Object { $_.id -eq $r1.Id }
Expect ($day.delivered -eq 2 -and $day.collected -eq 197) 'rider money for today matches'
$sales = (Call GET '/reports/daily-sales' $leader).Body
Expect ($sales.Count -eq 30 -and $sales[-1].orders -ge 2) 'daily sales: 30 days, today has the deliveries'

# 7. The leader's fixes
Expect ((Call PUT "/orders/$($cash.id)/amount" $leader @{ collectedAmount = 190 }).Body.collectedAmount -eq 190) 'the leader fixes a wrong amount'
$r = Call POST "/orders/$($cash.id)/undeliver" $leader
Expect ($r.Body.status -eq 'WithRider' -and $null -eq $r.Body.collectedAmount) 'the leader undoes a wrong "delivered"'
Expect ((Call POST "/my/orders/$($cash.id)/deliver" $r1.Token @{ collectedAmount = 197 }).Body.status -eq 'Delivered') 'the rider delivers it again'
Expect ((Call DELETE "/orders/$($cash.id)" $leader).Status -eq 409) 'a delivered order cannot be deleted'
Expect ((Call POST "/orders/$($atShop.id)/cancel" $leader).Body.status -eq 'Cancelled') 'the leader cancels the sent-back order'
Expect ((Call DELETE "/customers/$customerId" $leader).Status -eq 409) 'a customer with orders cannot be deleted'

# 8. Accounts
Expect ((Call POST "/users/$($me.id)/disable" $leader).Status -eq 409) 'the leader cannot disable himself'
Expect ((Call POST "/users/$($r2.Id)/disable" $leader).Status -eq 204) 'the leader disables rider 2'
Expect ((Call POST '/auth/login' $null @{ email = $r2.Email; password = 'Rider1234' }).Status -eq 401) 'a disabled rider cannot log in'

# 9. Refresh tokens (curl.exe keeps the HttpOnly cookie in a file)
$jar = [IO.Path]::GetTempFileName()
$old = [IO.Path]::GetTempFileName()
$body = [IO.Path]::GetTempFileName()
Set-Content -Path $body -Value (ConvertTo-Json @{ email = $r1.Email; password = 'Rider1234' } -Compress) -Encoding ASCII
$code = & curl.exe -s -o NUL -w '%{http_code}' -c $jar -H 'Content-Type: application/json' --data-binary "@$body" "$api/auth/login"
Expect ($code -eq '200') 'login sets the refresh cookie'
Copy-Item $jar $old -Force
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $jar -c $jar -X POST "$api/auth/refresh"
Expect ($code -eq '200') 'refresh gives a new access token and a new cookie'
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $old -X POST "$api/auth/refresh"
Expect ($code -eq '401') 'a refresh token works only once'
Copy-Item $jar $old -Force
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $jar -c $jar -X POST "$api/auth/logout"
Expect ($code -eq '204') 'logout'
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $old -X POST "$api/auth/refresh"
Expect ($code -eq '401') 'after logout the refresh token is gone from the database'
Remove-Item $jar, $old, $body

Write-Host 'API check passed.'
```

- [ ] **Step 2: Run it**

With the API running:

```bash
powershell -ExecutionPolicy Bypass -File backend/api-check.ps1 -LeaderEmail leader@wassal.test -LeaderPassword Leader1234
```

Expected: about 40 `ok  ...` lines and `API check passed.` If a line says `FAILED: ...`, fix the endpoint it names, restart the API and run the script again.

- [ ] **Step 3: Run every backend check once more**

```bash
dotnet build backend
dotnet run --project backend -- --test
```

Expected: `0 Warning(s)`, `0 Error(s)`, `All checks passed.`

- [ ] **Step 4: Commit**

```bash
git add backend
git commit -m "End-to-end API check of the money and security paths"
```
