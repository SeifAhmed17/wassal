using System.Globalization;
using System.Net.Mail;

namespace Wassal.Common;

/// <summary>The input limits of the design (section 4.9). Each one returns the cleaned value or throws a 400.</summary>
public static class Input
{
    public static string Text(string? value, string field, int min, int max)
    {
        string text = (value ?? "").Trim();
        if (text.Length < min || text.Length > max)
            throw AppError.BadRequest($"{field} must be {min} to {max} characters.");
        return text;
    }

    public static int Number(int value, string field, int min, int max)
    {
        if (value < min || value > max)
            throw AppError.BadRequest($"{field} must be a whole number from {min} to {max}.");
        return value;
    }

    /// <summary>Removes spaces, dashes and a leading +. Returns "" when what is left is not all digits.</summary>
    public static string CleanPhone(string? value)
    {
        string text = (value ?? "").Replace(" ", "").Replace("-", "").Trim();
        if (text.StartsWith('+')) text = text[1..];
        return text.Length > 0 && text.All(char.IsAsciiDigit) ? text : "";
    }

    public static string Phone(string? value)
    {
        string phone = CleanPhone(value);
        if (phone.Length is < 7 or > 15)
            throw AppError.BadRequest("Mobile number must be 7 to 15 digits.");
        return phone;
    }

    public static string Email(string? value)
    {
        string email = (value ?? "").Trim();
        if (email.Length > 100 || !MailAddress.TryCreate(email, out MailAddress? parsed) || parsed.Address != email)
            throw AppError.BadRequest("Enter a valid email address.");
        return email;
    }

    /// <summary>A day written YYYY-MM-DD, or the fallback when nothing was sent.</summary>
    public static DateOnly Day(string? value, DateOnly fallback)
    {
        if (string.IsNullOrWhiteSpace(value)) return fallback;
        if (!DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly day))
            throw AppError.BadRequest("Dates are written YYYY-MM-DD.");
        return day;
    }
}
