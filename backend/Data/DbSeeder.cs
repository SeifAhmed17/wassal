using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        await using AsyncServiceScope scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        if (config.GetValue<bool>("MigrateDatabaseOnStartup")) await db.Database.MigrateAsync();

        foreach (string role in Roles.All)
            if (!await roles.RoleExistsAsync(role))
                Ensure(await roles.CreateAsync(new IdentityRole<Guid>(role)), "role " + role);

        if (!await db.Places.AnyAsync())
        {
            db.Places.AddRange(MapData.Places.Select((name, id) => new Place { Id = id, Name = name }));
            await db.SaveChangesAsync();
        }

        List<Road> roads = await db.Roads.ToListAsync();
        bool same = roads.Count == MapData.Roads.Length && roads.All(road => MapData.Roads.Any(e => e.Km == road.Km &&
            ((e.From == road.FromPlaceId && e.To == road.ToPlaceId) || (e.From == road.ToPlaceId && e.To == road.FromPlaceId))));
        if (!same)
        {
            db.Roads.RemoveRange(roads);
            db.Roads.AddRange(MapData.Roads.Select(r => new Road { FromPlaceId = r.From, ToPlaceId = r.To, Km = r.Km }));
            await db.SaveChangesAsync();
        }

        if ((await users.GetUsersInRoleAsync(Roles.Leader)).Count == 0)
        {
            string Need(string key) => config[key] is { Length: > 0 } value
                ? value
                : throw new InvalidOperationException(
                    $"The database has no leader yet, and {key} is missing. In the backend folder run: dotnet user-secrets set \"{key}\" \"<value>\"");

            string email = Need("FirstLeader:Email");
            var leader = new AppUser { UserName = email, Email = email, FullName = Need("FirstLeader:Name"), MustChangePassword = true };
            Ensure(await users.CreateAsync(leader, Need("FirstLeader:Password")), "first leader");
            Ensure(await users.AddToRoleAsync(leader, Roles.Leader), "first leader's role");
        }
    }

    private static void Ensure(IdentityResult result, string what)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Seeding the {what} failed: " + string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}
