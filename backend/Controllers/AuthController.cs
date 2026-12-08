using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(AppDbContext db, UserManager<AppUser> users, TokenService tokens) : ControllerBase
{
    public record LoginRequest(string? Email, string? Password);
    public record ChangePasswordRequest(string? CurrentPassword, string? NewPassword);
    public record MeView(Guid Id, string Name, string Email, string Role, bool MustChangePassword);
    public record TokenResponse(string AccessToken, DateTime ExpiresAt, MeView User);

    [HttpPost("login")]
    public async Task<TokenResponse> Login(LoginRequest request)
    {
        AppUser? user = await users.FindByEmailAsync((request.Email ?? "").Trim());

        // Same answer for a wrong email and a wrong password, so nobody can test which emails exist.
        if (user is null || !await users.CheckPasswordAsync(user, request.Password ?? ""))
            throw AppError.Unauthorized("Wrong email or password.");
        if (await users.IsLockedOutAsync(user))
            throw AppError.Unauthorized("This account is disabled. Contact your leader.");

        return await IssueAsync(user);
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<TokenResponse>> Refresh()
    {
        string? token = Request.Cookies[TokenService.RefreshCookie];
        RefreshToken? stored = null;
        if (token is not null)
        {
            string hash = TokenService.Hash(token);
            stored = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash);
        }
        if (stored is null || stored.ExpiresAt <= DateTime.UtcNow)
        {
            return ExpiredSession();
        }

        // Each refresh token works once: it is replaced by a new one.
        db.RefreshTokens.Remove(stored);
        AppUser? user = await users.FindByIdAsync(stored.UserId.ToString());
        if (user is null || await users.IsLockedOutAsync(user))
        {
            await db.SaveChangesAsync();
            return ExpiredSession();
        }
        return await IssueAsync(user);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        string? token = Request.Cookies[TokenService.RefreshCookie];
        if (token is not null)
        {
            string hash = TokenService.Hash(token);
            await db.RefreshTokens.Where(t => t.TokenHash == hash).ExecuteDeleteAsync();
        }
        ClearCookie();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<MeView> Me() => await DescribeAsync(await CurrentUserAsync());

    [Authorize]
    [HttpPost("change-password")]
    public async Task<TokenResponse> ChangePassword(ChangePasswordRequest request)
    {
        AppUser user = await CurrentUserAsync();
        if (request.NewPassword is not null && request.NewPassword == request.CurrentPassword)
            throw AppError.BadRequest("Choose a password different from the current one.");
        IdentityResult changed = await users.ChangePasswordAsync(user, request.CurrentPassword ?? "", request.NewPassword ?? "");
        if (!changed.Succeeded)
            throw AppError.BadRequest(changed.Errors.Any(e => e.Code == "PasswordMismatch")
                ? "The current password is wrong."
                : string.Join(" ", changed.Errors.Select(e => e.Description)));

        user.MustChangePassword = false;
        (await users.UpdateAsync(user)).ThrowIfFailed();

        // Every other phone has to log in again; this one gets a fresh pair.
        await db.RefreshTokens.Where(t => t.UserId == user.Id).ExecuteDeleteAsync();
        return await IssueAsync(user);
    }

    private async Task<TokenResponse> IssueAsync(AppUser user)
    {
        MeView me = await DescribeAsync(user);
        var (accessToken, expiresAt) = tokens.CreateAccessToken(user, me.Role);

        DateTime now = DateTime.UtcNow, refreshExpires = now.AddDays(tokens.RefreshDays);
        string refreshToken = TokenService.NewRefreshToken();
        await db.RefreshTokens.Where(t => t.UserId == user.Id && t.ExpiresAt <= now).ExecuteDeleteAsync(); // tidy up
        db.RefreshTokens.Add(new RefreshToken { UserId = user.Id, TokenHash = TokenService.Hash(refreshToken), ExpiresAt = refreshExpires });
        await db.SaveChangesAsync();

        Response.Cookies.Append(TokenService.RefreshCookie, refreshToken, CookieOptions(refreshExpires));
        return new TokenResponse(accessToken, expiresAt, me);
    }

    // Returned, not thrown: the error handler would wipe the Set-Cookie that deletes the cookie.
    private ObjectResult ExpiredSession()
    {
        ClearCookie();
        return Problem(statusCode: 401, title: "Not logged in", detail: "Please log in again.");
    }

    private void ClearCookie() => Response.Cookies.Delete(TokenService.RefreshCookie, CookieOptions(null));

    private static CookieOptions CookieOptions(DateTime? expires) => new()
    {
        HttpOnly = true,              // page scripts cannot read it
        Secure = true,                // https only (browsers also accept it on http://localhost)
        SameSite = SameSiteMode.Strict,
        Path = TokenService.RefreshPath,
        Expires = expires,
    };

    private async Task<MeView> DescribeAsync(AppUser user)
    {
        IList<string> roles = await users.GetRolesAsync(user);
        return new MeView(user.Id, user.FullName, user.Email ?? "", roles.FirstOrDefault() ?? "", user.MustChangePassword);
    }

    private async Task<AppUser> CurrentUserAsync() =>
        await users.FindByIdAsync(User.Id().ToString()) ?? throw AppError.Unauthorized("Please log in again.");
}
