namespace Wassal.Algorithms;

public record Edge(int From, int To, int Km);

public class Graph(string[] names)
{
    public const int INF = int.MaxValue;
    private readonly int n = names.Length;
    private readonly List<(int v, int w)>[] adj = names.Select(_ => new List<(int v, int w)>()).ToArray();

    public string[] Names { get; } = names;

    public void AddRoad(int u, int v, int w)
    {
        adj[u].Add((v, w));
        adj[v].Add((u, w));
    }

    public List<Edge> Edges()
    {
        List<Edge> edges = [];
        for (int u = 0; u < n; u++)
            foreach (var (v, w) in adj[u])
                if (u < v) edges.Add(new(u, v, w));
        return edges;
    }

    public (int[] dist, int[] par) Dijkstra(int src)
    {
        int[] dist = new int[n], par = new int[n];
        Array.Fill(dist, INF);
        PriorityQueue<int, int> pq = new();
        dist[src] = 0; par[src] = -1;
        pq.Enqueue(src, 0);
        while (pq.TryDequeue(out int u, out int d))
        {
            if (d > dist[u]) continue;
            foreach (var (v, w) in adj[u])
            {
                if (d + w < dist[v])
                {
                    dist[v] = d + w;
                    par[v] = u;
                    pq.Enqueue(v, dist[v]);
                }
            }
        }
        return (dist, par);
    }

    public static List<int> Route(int[] par, int target)
    {
        List<int> path = [];
        for (int u = target; u != -1; u = par[u]) path.Add(u);
        path.Reverse();
        return path;
    }

    public List<Edge> Prim(int src)
    {
        int[] key = new int[n], par = new int[n];
        bool[] vis = new bool[n];
        Array.Fill(key, INF);
        List<Edge> treeEdges = [];
        PriorityQueue<int, int> pq = new();
        key[src] = 0; par[src] = -1;
        pq.Enqueue(src, 0);
        while (pq.TryDequeue(out int u, out _))
        {
            if (vis[u]) continue;
            vis[u] = true;
            if (par[u] != -1) treeEdges.Add(new(par[u], u, key[u]));
            foreach (var (v, w) in adj[u])
            {
                if (!vis[v] && w < key[v])
                {
                    key[v] = w;
                    par[v] = u;
                    pq.Enqueue(v, key[v]);
                }
            }
        }
        return treeEdges;
    }
}
