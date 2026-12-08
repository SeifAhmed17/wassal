using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

/// <summary>The leader creates every account; there is no sign-up.</summary>
[ApiController]
[Route("api/v1/users")]
[Authorize(Roles = Roles.Leader)]
public class UsersController(AppDbContext db, UserManager<AppUser> users) : ControllerBase
{
    public record UserView(Guid Id, string Name, string Email, string Role, bool Active);
    public record CreateUserRequest(string? Name, string? Email, string? Role, string? Password);
    public record PasswordRequest(string? Password);

    [HttpGet]
    public async Task<List<UserView>> List()
    {
        DateTimeOffset now = DateTimeOffset.UtcNow;
        return await (from user in db.Users
                      join userRole in db.UserRoles on user.Id equals userRole.UserId
                      join role in db.Roles on userRole.RoleId equals role.Id
                      orderby role.Name, user.FullName // "Leader" sorts before "Rider"
                      select new UserView(user.Id, user.FullName, user.Email!, role.Name!,
                          !(user.LockoutEnd != null && user.LockoutEnd > now)))
            .ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateUserRequest request)
    {
        string name = Input.Text(request.Name, "Name", 2, 60);
        string email = Input.Email(request.Email);
        if (request.Role is not (Roles.Leader or Roles.Rider))
            throw AppError.BadRequest("Role must be Leader or Rider.");
        if (await users.FindByEmailAsync(email) is not null)
            throw AppError.Conflict("An account with this email already exists.");

        var user = new AppUser { UserName = email, Email = email, FullName = name, MustChangePassword = true };
        (await users.CreateAsync(user, request.Password ?? "")).ThrowIfFailed(); // also checks the password rules
        (await users.AddToRoleAsync(user, request.Role)).ThrowIfFailed();
        return Created($"/api/v1/users/{user.Id}", new UserView(user.Id, name, email, request.Role, true));
    }

    [HttpPost("{id:guid}/disable")]
    public async Task<IActionResult> Disable(Guid id)
    {
        if (id == User.Id()) throw AppError.Conflict("You cannot disable your own account.");
        AppUser user = await FindAsync(id);
        (await users.SetLockoutEnabledAsync(user, true)).ThrowIfFailed();
        (await users.SetLockoutEndDateAsync(user, DateTimeOffset.MaxValue)).ThrowIfFailed(); // HHMS's way
        await db.RefreshTokens.Where(t => t.UserId == id).ExecuteDeleteAsync();
        return NoContent();
    }

    [HttpPost("{id:guid}/enable")]
    public async Task<IActionResult> Enable(Guid id)
    {
        AppUser user = await FindAsync(id);
        (await users.SetLockoutEndDateAsync(user, null)).ThrowIfFailed();
        return NoContent();
    }

    [HttpPost("{id:guid}/reset-password")]
    public async Task<IActionResult> ResetPassword(Guid id, PasswordRequest request)
    {
        AppUser user = await FindAsync(id);
        string resetToken = await users.GeneratePasswordResetTokenAsync(user);
        (await users.ResetPasswordAsync(user, resetToken, request.Password ?? "")).ThrowIfFailed(); // checks the rules first
        user.MustChangePassword = true;
        (await users.UpdateAsync(user)).ThrowIfFailed();
        await db.RefreshTokens.Where(t => t.UserId == id).ExecuteDeleteAsync();
        return NoContent();
    }

    private async Task<AppUser> FindAsync(Guid id) =>
        await users.FindByIdAsync(id.ToString()) ?? throw AppError.NotFound("No account with this id.");
}
