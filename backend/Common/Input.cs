using System.Globalization;
using System.Net.Mail;

namespace Wassal.Common;

public static class Input
{
    public static string Text(string? value, string field, int min, int max)
    {
        string text = (value ?? "").Trim();
        return text.Length >= min && text.Length <= max ? text : throw AppError.BadRequest($"{field} must be {min} to {max} characters.");
    }

    public static int Number(int value, string field, int min, int max) =>
        value >= min && value <= max ? value : throw AppError.BadRequest($"{field} must be a whole number from {min} to {max}.");

    public static string CleanPhone(string? value)
    {
        string text = (value ?? "").Replace(" ", "").Replace("-", "").Trim();
        if (text.StartsWith('+')) text = text[1..];
        return text.Length > 0 && text.All(char.IsAsciiDigit) ? text : "";
    }

    public static string Phone(string? value) =>
        CleanPhone(value) is { Length: >= 7 and <= 15 } phone ? phone : throw AppError.BadRequest("Mobile number must be 7 to 15 digits.");

    public static string Email(string? value)
    {
        string email = (value ?? "").Trim();
        return email.Length <= 100 && MailAddress.TryCreate(email, out MailAddress? parsed) && parsed.Address == email
            ? email
            : throw AppError.BadRequest("Enter a valid email address.");
    }

    public static DateOnly Day(string? value, DateOnly fallback) =>
        string.IsNullOrWhiteSpace(value) ? fallback
        : DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly day) ? day
        : throw AppError.BadRequest("Dates are written YYYY-MM-DD.");
}
