namespace Wassal.Algorithms;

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
