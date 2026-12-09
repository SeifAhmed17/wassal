namespace Wassal.Common;

public static class EgyptTime
{
    private static readonly TimeZoneInfo Zone = TimeZoneInfo.TryFindSystemTimeZoneById("Africa/Cairo", out TimeZoneInfo? cairo)
        ? cairo
        : TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time");

    public static DateOnly DayOf(DateTime utc) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone));

    public static DateOnly Today() => DayOf(DateTime.UtcNow);

    public static (DateTime From, DateTime To) UtcRange(DateOnly day) => (StartUtc(day), StartUtc(day.AddDays(1)));

    private static DateTime StartUtc(DateOnly day)
    {
        DateTime local = day.ToDateTime(TimeOnly.MinValue);
        if (Zone.IsInvalidTime(local)) local = local.AddHours(1);
        return TimeZoneInfo.ConvertTimeToUtc(local, Zone);
    }
}
