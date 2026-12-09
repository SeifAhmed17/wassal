namespace Wassal.Models;

public class Road
{
    public int Id { get; set; }
    public int FromPlaceId { get; set; }
    public int ToPlaceId { get; set; }
    public int Km { get; set; }
}
