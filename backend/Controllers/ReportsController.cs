using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = Roles.Leader)]
public class ReportsController(AppDbContext db, UserManager<AppUser> users) : ControllerBase
{
    public record RiderToday(Guid Id, string Name, int InHand, int Delivered, int Fees);
    public record TodayView(int Waiting, int SentBack, int WithRiders, int DeliveredToday, List<RiderToday> Riders);
    public record RiderDay(Guid Id, string Name, int Delivered, int Fees);
    public record SalesDay(DateOnly Date, int Orders, int Sales);

    /// <summary>The leader's first page: what is waiting, what is out, and each active rider's day (his delivery fees, not the order money).</summary>
    [HttpGet("today")]
    public async Task<TodayView> Today()
    {
        var (from, to) = EgyptTime.UtcRange(EgyptTime.Today());
        var open = await db.Orders.Where(o => o.DeliveredAt == null && o.CancelledAt == null)
            .Select(o => new { o.RiderId, o.NotDeliveredReason }).ToListAsync();
        var delivered = await db.Orders.Where(o => o.DeliveredAt >= from && o.DeliveredAt < to)
            .Select(o => new { o.RiderId, o.DeliveryFee }).ToListAsync();

        DateTimeOffset now = DateTimeOffset.UtcNow;
        IEnumerable<AppUser> riders = (await users.GetUsersInRoleAsync(Roles.Rider))
            .Where(u => !(u.LockoutEnd > now))
            .OrderBy(u => u.FullName);

        return new TodayView(
            open.Count(o => o.RiderId == null),
            open.Count(o => o.RiderId == null && o.NotDeliveredReason != null),
            open.Count(o => o.RiderId != null),
            delivered.Count,
            riders.Select(r => new RiderToday(
                r.Id, r.FullName,
                open.Count(o => o.RiderId == r.Id),
                delivered.Count(d => d.RiderId == r.Id),
                delivered.Where(d => d.RiderId == r.Id).Sum(d => d.DeliveryFee))).ToList());
    }

    /// <summary>Each rider's deliveries and delivery fees (not the order money) over Cairo days, disabled riders included. Default: today. Optional: one area.</summary>
    [HttpGet("riders")]
    public async Task<List<RiderDay>> Riders(string? from, string? to, int? placeId)
    {
        var (first, last) = Days(from, to, 1);
        DateTime start = EgyptTime.UtcRange(first).From, end = EgyptTime.UtcRange(last).To;
        var query = db.Orders.Where(o => o.DeliveredAt >= start && o.DeliveredAt < end && o.RiderId != null);
        if (placeId is not null) query = query.Where(o => o.PlaceId == placeId);
        var delivered = await query.Select(o => new { RiderId = o.RiderId!.Value, o.DeliveryFee }).ToListAsync();
        List<Guid> ids = delivered.Select(d => d.RiderId).Distinct().ToList();
        Dictionary<Guid, string> names = await db.Users.Where(u => ids.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.FullName);

        return delivered
            .GroupBy(d => d.RiderId)
            .Select(g => new RiderDay(g.Key, names[g.Key], g.Count(), g.Sum(d => d.DeliveryFee)))
            .OrderBy(r => r.Name)
            .ToList();
    }

    /// <summary>Orders delivered per day and their value (price + fee, prepaid included). Default: the last 30 days. Optional: one rider, one area.</summary>
    [HttpGet("daily-sales")]
    public async Task<List<SalesDay>> DailySales(string? from, string? to, Guid? riderId, int? placeId)
    {
        var (first, last) = Days(from, to, 30);
        DateTime start = EgyptTime.UtcRange(first).From, end = EgyptTime.UtcRange(last).To;
        var query = db.Orders.Where(o => o.DeliveredAt >= start && o.DeliveredAt < end);
        if (riderId is not null) query = query.Where(o => o.RiderId == riderId);
        if (placeId is not null) query = query.Where(o => o.PlaceId == placeId);
        var rows = await query.Select(o => new { DeliveredAt = o.DeliveredAt!.Value, o.Price, o.DeliveryFee }).ToListAsync();
        var byDay = rows
            .GroupBy(r => EgyptTime.DayOf(r.DeliveredAt))
            .ToDictionary(g => g.Key, g => new SalesDay(g.Key, g.Count(), g.Sum(r => r.Price + r.DeliveryFee)));

        var days = new List<SalesDay>();
        for (DateOnly day = first; day <= last; day = day.AddDays(1))
            days.Add(byDay.TryGetValue(day, out SalesDay? sales) ? sales : new SalesDay(day, 0, 0));
        return days;
    }

    /// <summary>A from–to range of Cairo days: to defaults to today, from to the last <paramref name="defaultDays"/> days up to it; at most 366 days.</summary>
    static (DateOnly First, DateOnly Last) Days(string? from, string? to, int defaultDays)
    {
        DateOnly last = Input.Day(to, EgyptTime.Today());
        DateOnly first = Input.Day(from, last.AddDays(1 - defaultDays));
        if (first > last) throw AppError.BadRequest("The start date must not be after the end date.");
        if (last.DayNumber - first.DayNumber + 1 > 366) throw AppError.BadRequest("Choose at most 366 days.");
        return (first, last);
    }
}
