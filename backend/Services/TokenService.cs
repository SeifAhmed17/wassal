using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Wassal.Services;

public class TokenService(SymmetricSecurityKey key)
{
    public const string Issuer = "Wassal";

    public (string Token, DateTime ExpiresAt) CreateAccessToken(AppUser user, string role)
    {
        DateTime expiresAt = DateTime.UtcNow.AddMinutes(15);
        List<Claim> claims = [new("sub", user.Id.ToString()), new("role", role), new("name", user.FullName), new("email", user.Email ?? "")];
        if (user.MustChangePassword) claims.Add(new("mcp", "true"));

        string token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = Issuer,
            Audience = Issuer,
            Subject = new ClaimsIdentity(claims),
            Expires = expiresAt,
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256),
        });
        return (token, expiresAt);
    }

    public static string NewRefreshToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

public static class UserExtensions
{
    public static Guid Id(this ClaimsPrincipal user) => Guid.Parse(user.FindFirst("sub")!.Value);
}
