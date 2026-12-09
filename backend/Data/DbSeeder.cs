using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Data;

/// <summary>
/// Runs at every start; each step only does something when it is missing:
/// the two roles, the map, the first leader, and (when SeedDemoData is true) 7 demo customers.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        await using AsyncServiceScope scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        foreach (string role in Roles.All)
            if (!await roles.RoleExistsAsync(role))
                Ensure(await roles.CreateAsync(new IdentityRole<Guid>(role)), "role " + role);

        if (!await db.Places.AnyAsync())
        {
            db.Places.AddRange(MapData.Places.Select((name, id) => new Place { Id = id, Name = name }));
            await db.SaveChangesAsync();
        }

        // MapData holds the roads: when the database's differ (a road added, removed or measured
        // again), they are replaced. Nothing else points at a road, so this loses nothing.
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

        if (config.GetValue("SeedDemoData", true) && !await db.Customers.AnyAsync())
        {
            var city = scope.ServiceProvider.GetRequiredService<CityMap>();
            (string name, string place, int price, string description)[] demo =
            {
                ("Ahmed Hassan", "El Dahar", 120, "2 pizza + Pepsi"),
                ("Mona Ali", "Sakkala", 85, "Panadol + vitamin C"),
                ("Youssef Adel", "El Gouna", 300, "Weekly groceries"),
                ("Sara Mahmoud", "Hurghada University", 60, "Koshary for two"),
                ("Karim Nabil", "Makadi", 450, "Party order"),
                ("Nour Ibrahim", "El Mamsha", 150, "Shawarma meal"),
                ("Hana Samir", "Senzo Mall", 210, "Baby milk + diapers"),
            };
            for (int i = 0; i < demo.Length; i++)
            {
                int placeId = Array.IndexOf(MapData.Places, demo[i].place);
                var (km, fee) = city.Quote(placeId);
                var customer = new Customer
                {
                    Name = demo[i].name,
                    Phone = "0100000000" + i, // fake numbers: 01000000000 to 01000000006
                    PlaceId = placeId,
                    Address = $"Street {10 + i}, Building {i + 1}",
                };
                db.Orders.Add(new Order
                {
                    Customer = customer,
                    PlaceId = placeId,
                    Address = customer.Address,
                    Description = demo[i].description,
                    Price = demo[i].price,
                    DistanceKm = km,
                    DeliveryFee = fee,
                    CreatedAt = DateTime.UtcNow,
                });
            }
            await db.SaveChangesAsync();
        }
    }

    private static void Ensure(IdentityResult result, string what)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Seeding the {what} failed: " + string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}
