namespace Wassal.Algorithms;

public record Edge(int From, int To, int Km);

public class Graph(string[] names)
{
    private const int Infinity = int.MaxValue;
    private readonly int[,] km = new int[names.Length, names.Length];

    public string[] Names { get; } = names;
    public int Order => Names.Length;

    public void AddRoad(int a, int b, int distance) => km[a, b] = km[b, a] = distance;

    public List<Edge> Edges()
    {
        var edges = new List<Edge>();
        for (int a = 0; a < Order; a++)
            for (int b = a + 1; b < Order; b++)
                if (km[a, b] != 0) edges.Add(new(a, b, km[a, b]));
        return edges;
    }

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
            if (selected == -1) break;

            finished[selected] = true;
            for (int next = 0; next < Order; next++)
            {
                if (km[selected, next] == 0 || finished[next]) continue;
                int through = dist[selected] + km[selected, next];
                if (through < dist[next]) (dist[next], prev[next]) = (through, selected);
            }
        }
        return (dist, prev);
    }

    public static bool Reachable(int distance) => distance != Infinity;

    public static List<int> Route(int[] prev, int target)
    {
        var route = new List<int>();
        for (int at = target; at != -1; at = prev[at]) route.Add(at);
        route.Reverse();
        return route;
    }

    public List<Edge> Prim(int start)
    {
        var tree = new List<Edge>();
        var inTree = new bool[Order];
        inTree[start] = true;

        while (tree.Count < Order - 1)
        {
            Edge? cheapest = null;
            for (int a = 0; a < Order; a++)
            {
                if (!inTree[a]) continue;
                for (int b = 0; b < Order; b++)
                    if (!inTree[b] && km[a, b] != 0 && (cheapest == null || km[a, b] < cheapest.Km))
                        cheapest = new(a, b, km[a, b]);
            }
            if (cheapest == null) break;
            inTree[cheapest.To] = true;
            tree.Add(cheapest);
        }
        return tree;
    }

    public List<Edge> Kruskal()
    {
        List<Edge> sorted = Edges();
        sorted.Sort((x, y) => x.Km.CompareTo(y.Km));

        int[] group = Enumerable.Range(0, Order).ToArray();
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
