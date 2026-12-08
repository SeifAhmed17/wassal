namespace Wassal.Common;

/// <summary>
/// "A day" in Wassal is a day in Egypt, whatever the server's own clock is.
/// Times are stored in UTC; these helpers turn them into Cairo days and back.
/// </summary>
public static class EgyptTime
{
    public static readonly TimeZoneInfo Zone = FindZone();

    public static DateOnly DayOf(DateTime utc) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone));

    public static DateOnly Today() => DayOf(DateTime.UtcNow);

    /// <summary>The UTC moment a Cairo day starts, and the moment the next one starts.</summary>
    public static (DateTime From, DateTime To) UtcRange(DateOnly day) => (StartUtc(day), StartUtc(day.AddDays(1)));

    private static DateTime StartUtc(DateOnly day)
    {
        DateTime local = day.ToDateTime(TimeOnly.MinValue);
        // On the first day of summer time the clocks jump from 00:00 to 01:00, so the day starts at 01:00.
        if (Zone.IsInvalidTime(local)) local = local.AddHours(1);
        return TimeZoneInfo.ConvertTimeToUtc(local, Zone);
    }

    private static TimeZoneInfo FindZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time"); }
    }
}
