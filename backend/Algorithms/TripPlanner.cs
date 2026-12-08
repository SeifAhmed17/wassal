namespace Wassal.Algorithms;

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
