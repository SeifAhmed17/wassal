using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Wassal.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Place> Places => Set<Place>();
    public DbSet<Road> Roads => Set<Road>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        // Every time is stored in UTC; reading it back marks it as UTC so the JSON ends in "Z".
        configuration.Properties<DateTime>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<AppUser>().Property(u => u.FullName).HasMaxLength(60);

        builder.Entity<Place>(place =>
        {
            place.Property(p => p.Id).ValueGeneratedNever(); // the graph's matrix index, set by the seeder
            place.Property(p => p.Name).HasMaxLength(40);
        });

        builder.Entity<Road>(road =>
        {
            road.HasOne<Place>().WithMany().HasForeignKey(r => r.FromPlaceId).OnDelete(DeleteBehavior.Restrict);
            road.HasOne<Place>().WithMany().HasForeignKey(r => r.ToPlaceId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Customer>(customer =>
        {
            customer.Property(c => c.Name).HasMaxLength(60);
            customer.Property(c => c.Phone).HasMaxLength(15);
            customer.HasIndex(c => c.Phone).IsUnique();
            customer.Property(c => c.Address).HasMaxLength(200);
            customer.HasOne<Place>().WithMany().HasForeignKey(c => c.PlaceId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Order>(order =>
        {
            order.Ignore(o => o.Status);
            order.Ignore(o => o.Total);
            order.Property(o => o.Address).HasMaxLength(200);
            order.Property(o => o.Description).HasMaxLength(200);
            order.Property(o => o.NotDeliveredReason).HasMaxLength(200);
            order.Property(o => o.RowVersion).IsRowVersion(); // two people changing one order: the second gets 409
            order.HasOne(o => o.Customer).WithMany().HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne<Place>().WithMany().HasForeignKey(o => o.PlaceId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne(o => o.Rider).WithMany().HasForeignKey(o => o.RiderId).OnDelete(DeleteBehavior.Restrict);
            order.HasOne<Trip>().WithMany().HasForeignKey(o => o.TripId).OnDelete(DeleteBehavior.Restrict);
            order.HasIndex(o => o.CreatedAt);
            order.HasIndex(o => o.DeliveredAt);
        });

        builder.Entity<Trip>().HasOne<AppUser>().WithMany().HasForeignKey(t => t.RiderId).OnDelete(DeleteBehavior.Restrict);

        builder.Entity<RefreshToken>(token =>
        {
            token.Property(t => t.TokenHash).HasMaxLength(64);
            token.HasIndex(t => t.TokenHash).IsUnique();
            token.HasOne<AppUser>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }

    internal sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
        value => value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
