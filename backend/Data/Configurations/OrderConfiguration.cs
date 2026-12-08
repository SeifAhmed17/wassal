using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Wassal.Data.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> order)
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
        order.HasOne(o => o.SentBackBy).WithMany().HasForeignKey(o => o.SentBackById).OnDelete(DeleteBehavior.Restrict);
        order.HasOne<Trip>().WithMany().HasForeignKey(o => o.TripId).OnDelete(DeleteBehavior.Restrict);
        order.HasIndex(o => o.CreatedAt);
        order.HasIndex(o => o.DeliveredAt);
    }
}
