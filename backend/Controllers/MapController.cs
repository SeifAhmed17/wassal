using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/map")]
[Authorize]
public class MapController(CityMap city) : ControllerBase
{
    public record MapView(List<Place> Places, List<Edge> Roads);
    public record RouteView(List<int> Places, int DistanceKm);

    [HttpGet]
    public MapView Get() =>
        new(city.Graph.Names.Select((name, id) => new Place { Id = id, Name = name }).ToList(), city.Graph.Edges());

    [HttpGet("route")]
    [Authorize(Roles = Roles.Leader)]
    public RouteView Route(int from, int to)
    {
        var (dist, par) = city.Graph.Dijkstra(city.RequirePlace(from));
        return dist[city.RequirePlace(to)] != Graph.INF
            ? new(Graph.Route(par, to), dist[to])
            : throw AppError.Conflict("There is no road between these two areas.");
    }
}
