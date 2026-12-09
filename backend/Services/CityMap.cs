using Microsoft.EntityFrameworkCore;

namespace Wassal.Services;

public record FeeQuote(int DistanceKm, int DeliveryFee);

public class CityMap(Graph graph)
{
    private const int BaseFee = 15, FeePerKm = 2;
    private readonly int[] fromShop = graph.ShortestPaths(MapData.Shop).dist;

    public Graph Graph { get; } = graph;

    public static CityMap Load(IServiceProvider services)
    {
        using IServiceScope scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var graph = new Graph(db.Places.AsNoTracking().OrderBy(p => p.Id).Select(p => p.Name).ToArray());
        foreach (Road road in db.Roads.AsNoTracking()) graph.AddRoad(road.FromPlaceId, road.ToPlaceId, road.Km);
        return new CityMap(graph);
    }

    public int RequirePlace(int id) => id >= 0 && id < Graph.Order ? id : throw AppError.BadRequest("Unknown area.");

    public string NameOf(int id) => Graph.Names[id];

    public FeeQuote Quote(int placeId)
    {
        int km = fromShop[RequirePlace(placeId)];
        return Graph.Reachable(km)
            ? new(km, BaseFee + FeePerKm * km)
            : throw AppError.Conflict($"The shop has no road to {NameOf(placeId)}.");
    }
}
