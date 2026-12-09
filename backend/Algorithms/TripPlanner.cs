namespace Wassal.Algorithms;

public record TripLeg(int From, int To, List<int> Places, int Km);

public static class TripPlanner
{
    public static List<int> Plan(Graph map, int shop, IEnumerable<int> places)
    {
        List<int> points = [shop, .. places.Distinct().Where(p => p != shop)];
        int[][] dist = points.Select(p => map.ShortestPaths(p).dist).ToArray();

        var small = new Graph(points.Select(p => map.Names[p]).ToArray());
        for (int a = 0; a < points.Count; a++)
            for (int b = a + 1; b < points.Count; b++)
            {
                int km = dist[a][points[b]];
                if (!Graph.Reachable(km))
                    throw new InvalidOperationException($"No road from {map.Names[points[a]]} to {map.Names[points[b]]}.");
                small.AddRoad(a, b, km);
            }

        var children = points.Select(_ => new List<int>()).ToList();
        foreach (Edge edge in small.Prim(0)) children[edge.From].Add(edge.To);
        var order = new List<int>();
        void Visit(int point)
        {
            order.Add(points[point]);
            foreach (int child in children[point]) Visit(child);
        }
        Visit(0);
        return order[1..];
    }

    public static List<TripLeg> Legs(Graph map, int shop, List<int> stops)
    {
        if (stops.Count == 0) return [];
        List<int> path = [shop, .. stops, shop];
        var legs = new List<TripLeg>();
        for (int i = 0; i + 1 < path.Count; i++)
        {
            var (dist, prev) = map.ShortestPaths(path[i]);
            legs.Add(new(path[i], path[i + 1], Graph.Route(prev, path[i + 1]), dist[path[i + 1]]));
        }
        return legs;
    }
}
