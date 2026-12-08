using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Controllers;

/// <summary>
/// The rider's own orders. Every query filters on the logged-in rider, so another rider's
/// order answers 404, never 403, and gives nothing away.
/// </summary>
[ApiController]
[Route("api/v1/my")]
[Authorize(Roles = Roles.Rider)]
public class MyController(AppDbContext db, CityMap city) : ControllerBase
{
    public record ReasonRequest(string? Reason);
    public record StopView(int Number, int PlaceId, string PlaceName, bool Done, List<OrderView> Orders);
    public record LegView(int From, int To, List<int> Places, int Km);
    public record TripView(int Id, DateTime StartedAt, List<StopView> Stops, List<LegView> Legs, int TotalKm);
    public record MyTripView(TripView? Trip, List<OrderView> Waiting);
    public record HistoryDay(DateOnly Date, List<OrderView> Orders, int Collected);

    [HttpGet("trip")]
    public async Task<MyTripView> GetTrip() => await BuildAsync(User.Id());

    /// <summary>
    /// "Start trip", pressed at the shop: every order he still has is planned (Dijkstra, Prim,
    /// preorder walk) and the stop numbers are saved, so the order never changes while he is out.
    /// </summary>
    [HttpPost("trip")]
    public async Task<MyTripView> StartTrip()
    {
        Guid me = User.Id();
        List<Order> open = await db.Orders.Where(o => o.RiderId == me && o.DeliveredAt == null && o.CancelledAt == null).ToListAsync();
        if (open.Count == 0) throw AppError.Conflict("You have no orders to deliver.");

        TripPlan plan = TripPlanner.Plan(city.Graph, MapData.Shop, open.Select(o => o.PlaceId));
        await using var tx = await db.Database.BeginTransactionAsync(); // both saves or neither
        var trip = new Trip { RiderId = me, StartedAt = DateTime.UtcNow };
        db.Trips.Add(trip);
        await db.SaveChangesAsync(); // gives the trip its id

        foreach (Order order in open) // orders still out from an older trip move into this one
        {
            order.TripId = trip.Id;
            order.TripStop = order.PlaceId == MapData.Shop ? 0 : plan.Stops.IndexOf(order.PlaceId) + 1; // stop 0: the shop's own area, first
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return await BuildAsync(me);
    }

    [HttpPost("orders/{id:int}/deliver")]
    public async Task<OrderView> Deliver(int id, AmountRequest request)
    {
        Order order = await MineAsync(id);
        order.Deliver(Input.Number(request.CollectedAmount, "Collected amount", 0, 200_000), DateTime.UtcNow);
        await db.SaveChangesAsync();
        return OrderView.From(order, city);
    }

    [HttpPost("orders/{id:int}/not-delivered")]
    public async Task<IActionResult> NotDelivered(int id, ReasonRequest request)
    {
        Order order = await MineAsync(id);
        order.SendBack(Input.Text(request.Reason, "Reason", 3, 200));
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>
    /// Everything he delivered, and his orders the leader cancelled (so he knows they are off),
    /// by Cairo day, newest first.
    /// </summary>
    [HttpGet("history")]
    public async Task<List<HistoryDay>> History()
    {
        Guid me = User.Id();
        // ponytail: returns every order; fine for a few thousand per rider, page it by month if it grows.
        List<Order> done = await OrderView.Query(db)
            .Where(o => o.RiderId == me && (o.DeliveredAt != null || o.CancelledAt != null))
            .OrderByDescending(o => o.DeliveredAt ?? o.CancelledAt)
            .ToListAsync();
        return done
            .GroupBy(o => EgyptTime.DayOf((o.DeliveredAt ?? o.CancelledAt)!.Value))
            .Select(day => new HistoryDay(day.Key, day.Select(o => OrderView.From(o, city)).ToList(), day.Sum(o => o.CollectedAmount ?? 0)))
            .ToList();
    }

    private async Task<MyTripView> BuildAsync(Guid me)
    {
        List<Order> open = await OrderView.Query(db)
            .Where(o => o.RiderId == me && o.DeliveredAt == null && o.CancelledAt == null)
            .OrderBy(o => o.Id)
            .ToListAsync();
        Trip? latest = await db.Trips.Where(t => t.RiderId == me).OrderByDescending(t => t.Id).FirstOrDefaultAsync();

        // His latest trip counts while it still has an order to deliver.
        TripView? trip = null;
        if (latest is not null && open.Any(o => o.TripId == latest.Id))
        {
            List<Order> inTrip = await OrderView.Query(db)
                .Where(o => o.TripId == latest.Id && o.RiderId == me && o.CancelledAt == null)
                .ToListAsync(); // delivered ones stay, marked done, so the stop numbers never move
            List<StopView> stops = inTrip
                .GroupBy(o => o.TripStop!.Value)
                .OrderBy(stop => stop.Key)
                .Select(stop => new StopView(
                    stop.Key, stop.First().PlaceId, city.NameOf(stop.First().PlaceId),
                    stop.All(o => o.Status == OrderStatus.Delivered),
                    stop.OrderBy(o => o.Id).Select(o => OrderView.From(o, city)).ToList()))
                .ToList();
            List<TripLeg> legs = TripPlanner.Legs(city.Graph, MapData.Shop,
                stops.Where(s => s.PlaceId != MapData.Shop).Select(s => s.PlaceId).ToList());
            trip = new TripView(latest.Id, latest.StartedAt, stops,
                legs.Select(l => new LegView(l.From, l.To, l.Places, l.Km)).ToList(), legs.Sum(l => l.Km));
        }

        List<OrderView> waiting = open
            .Where(o => trip is null || o.TripId != trip.Id)
            .Select(o => OrderView.From(o, city))
            .ToList();
        return new MyTripView(trip, waiting);
    }

    private async Task<Order> MineAsync(int id)
    {
        Guid me = User.Id();
        return await OrderView.Query(db).SingleOrDefaultAsync(o => o.Id == id && o.RiderId == me)
            ?? throw AppError.NotFound("No order with this number.");
    }
}
