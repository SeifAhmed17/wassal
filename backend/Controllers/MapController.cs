using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/map")]
[Authorize]
public class MapController(CityMap city) : ControllerBase
{
    public record PlaceView(int Id, string Name);
    public record RoadView(int From, int To, int Km);
    public record MapView(List<PlaceView> Places, List<RoadView> Roads);
    public record RouteView(List<int> Places, int DistanceKm);
    public record TreeView(List<RoadView> Roads, int TotalKm);
    public record NetworkView(TreeView Prim, TreeView Kruskal);

    /// <summary>The whole map: its areas and roads. The rider's trip page draws it too.</summary>
    [HttpGet]
    public MapView Get()
    {
        Graph g = city.Graph;
        return new MapView(
            g.Names.Select((name, id) => new PlaceView(id, name)).ToList(),
            g.Edges().Select(Road).ToList());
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
