using Microsoft.EntityFrameworkCore;

namespace Wassal.Dtos;

public record CustomerRef(int Id, string Name, string Phone);
public record PersonRef(Guid Id, string Name);
public record AmountRequest(int CollectedAmount);

/// <summary>An order as every answer shows it (design section 4.5).</summary>
public record OrderView(
    int Id, DateTime CreatedAt, OrderStatus Status, CustomerRef Customer,
    int PlaceId, string PlaceName, string Address, string Description,
    int Price, int DeliveryFee, int Total, int DistanceKm, bool Prepaid,
    PersonRef? Rider, int? CollectedAmount, DateTime? DeliveredAt, DateTime? CancelledAt,
    string? NotDeliveredReason, PersonRef? SentBackBy, int? TripStop)
{
    public static OrderView From(Order o, CityMap city) => new(
        o.Id, o.CreatedAt, o.Status, new CustomerRef(o.Customer.Id, o.Customer.Name, o.Customer.Phone),
        o.PlaceId, city.NameOf(o.PlaceId), o.Address, o.Description,
        o.Price, o.DeliveryFee, o.Total, o.DistanceKm, o.Prepaid,
        o.Rider is null ? null : new PersonRef(o.Rider.Id, o.Rider.FullName),
        o.CollectedAmount, o.DeliveredAt, o.CancelledAt, o.NotDeliveredReason,
        o.SentBackBy is null ? null : new PersonRef(o.SentBackBy.Id, o.SentBackBy.FullName), o.TripStop);

    /// <summary>Orders with what a view needs loaded.</summary>
    public static IQueryable<Order> Query(AppDbContext db) =>
        db.Orders.Include(o => o.Customer).Include(o => o.Rider).Include(o => o.SentBackBy);
}
