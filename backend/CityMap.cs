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
