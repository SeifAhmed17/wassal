namespace Wassal.Models;

public class Trip
{
    public int Id { get; set; }
    public Guid RiderId { get; set; }
    public DateTime StartedAt { get; set; }
}
