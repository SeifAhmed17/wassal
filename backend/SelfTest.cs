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
