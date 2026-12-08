namespace Wassal.Models;

/// <summary>One "Start trip" press. Its orders carry the stop numbers.</summary>
public class Trip
{
    public int Id { get; set; }
    public Guid RiderId { get; set; }
    public DateTime StartedAt { get; set; }
}
