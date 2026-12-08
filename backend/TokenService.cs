using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Wassal.Data;

namespace Wassal;

/// <summary>
/// Access tokens: short JWTs the frontend keeps in memory and sends with every request.
/// Refresh tokens: random strings in an HttpOnly cookie; the database keeps only their hash.
/// </summary>
public class TokenService(IConfiguration config)
{
    public const string RefreshCookie = "wassal_refresh";
    public const string RefreshPath = "/api/v1/auth";

    public int RefreshDays => config.GetValue("Auth:RefreshTokenDays", 7);

    public (string Token, DateTime ExpiresAt) CreateAccessToken(AppUser user, string role)
    {
        DateTime expiresAt = DateTime.UtcNow.AddMinutes(config.GetValue("Auth:AccessTokenMinutes", 15));
        var claims = new List<Claim>
        {
            new("sub", user.Id.ToString()),
            new("role", role),
            new("name", user.FullName),
            new("email", user.Email ?? ""),
        };
        if (user.MustChangePassword) claims.Add(new("mcp", "true")); // read by the middleware in Program.cs

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = config["Jwt:Issuer"],
            Audience = config["Jwt:Audience"],
            Subject = new ClaimsIdentity(claims),
            Expires = expiresAt,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!)), SecurityAlgorithms.HmacSha256),
        };
        return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }

    public static string NewRefreshToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

public static class UserExtensions
{
    /// <summary>The logged-in user's id, from the token's "sub" claim.</summary>
    public static Guid Id(this ClaimsPrincipal user) => Guid.Parse(user.FindFirst("sub")!.Value);
}
