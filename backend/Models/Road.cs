namespace Wassal.Models;

/// <summary>A two-way road between two places: an edge of the graph.</summary>
public class Road
{
    public int Id { get; set; }
    public int FromPlaceId { get; set; }
    public int ToPlaceId { get; set; }
    public int Km { get; set; }
}
