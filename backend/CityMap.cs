using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal;

/// <summary>
/// The city map, built once. The map never changes while the app runs, and Graph only
/// reads it after loading, so every request can share one CityMap without a lock.
/// </summary>
public class CityMap
{
    private readonly int[] fromShop;

    public CityMap(Graph graph, int baseFee, int feePerKm)
    {
        Graph = graph;
        BaseFee = baseFee;
        FeePerKm = feePerKm;
        fromShop = graph.ShortestPaths(MapData.Shop).dist;
    }

    /// <summary>Reads the map from the database. Registered as a singleton factory, so it runs once.</summary>
    public static CityMap Load(IServiceProvider services)
    {
        using IServiceScope scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        string[] names = db.Places.AsNoTracking().OrderBy(p => p.Id).Select(p => p.Name).ToArray();
        var graph = new Graph(names);
        foreach (Road road in db.Roads.AsNoTracking()) graph.AddRoad(road.FromPlaceId, road.ToPlaceId, road.Km);

        var config = services.GetRequiredService<IConfiguration>();
        return new CityMap(graph, config.GetValue("Delivery:BaseFee", 15), config.GetValue("Delivery:FeePerKm", 2));
    }

    public Graph Graph { get; }
    public int BaseFee { get; }
    public int FeePerKm { get; }

    public bool IsPlace(int id) => id >= 0 && id < Graph.Order;

    public int RequirePlace(int id) => IsPlace(id) ? id : throw AppError.BadRequest("Unknown area.");

    public string NameOf(int id) => Graph.Names[id];

    /// <summary>The shortest distance from the shop (Dijkstra) and the fee: BaseFee + FeePerKm x km.</summary>
    public (int DistanceKm, int DeliveryFee) Quote(int placeId)
    {
        RequirePlace(placeId);
        int km = fromShop[placeId];
        if (!Graph.Reachable(km)) throw AppError.Conflict($"The shop has no road to {NameOf(placeId)}.");
        return (km, BaseFee + FeePerKm * km);
    }
}
