namespace Wassal.Models;

/// <summary>An area of the city: a node of the graph.</summary>
public class Place
{
    public int Id { get; set; } // 0 to 14, the graph's matrix index; 0 is the shop
    public string Name { get; set; } = "";
}
