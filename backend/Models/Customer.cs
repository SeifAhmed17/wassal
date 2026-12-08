namespace Wassal.Models;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Phone { get; set; } = ""; // digits only, unique
    public int PlaceId { get; set; }
    public string Address { get; set; } = "";
}
