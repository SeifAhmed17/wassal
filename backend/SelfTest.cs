using Wassal.Data;

namespace Wassal;

/// <summary>Run with: dotnet run --project backend -- --test. Stops at the first check that fails.</summary>
public static class SelfTest
{
    public static void Run()
    {
        TestGraph();
        TestSeededMap();
        TestTripByHand();
        TestTripAgainstBruteForce();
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

        for (int round = 0; round < 30; round++)
        {
            int count = random.Next(2, 7);
            List<int> places = Enumerable.Range(1, map.Order - 1).OrderBy(_ => random.Next()).Take(count).ToList();
            TripPlan trip = TripPlanner.Plan(map, MapData.Shop, places);
            int best = BestRoundTrip(distance, MapData.Shop, places);
            string where = $"trip round {round} (areas {string.Join(",", places)}): ";

            if (!trip.Stops.OrderBy(p => p).SequenceEqual(places.OrderBy(p => p)))
                throw new Exception("FAILED: " + where + "stops are not each area exactly once");
            if (trip.TotalKm < best || trip.TotalKm > 2 * best)
                throw new Exception("FAILED: " + where + $"{trip.TotalKm} km is outside best {best} to twice the best");
            if (!LegsConnect(trip, MapData.Shop))
                throw new Exception("FAILED: " + where + "legs do not connect");
        }
        Console.WriteLine("ok  trip on 30 random sets of 2 to 6 areas: every stop once, legs connect, between the best and twice the best");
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
}
