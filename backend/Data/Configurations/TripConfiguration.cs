using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Wassal.Data.Configurations;

public class TripConfiguration : IEntityTypeConfiguration<Trip>
{
    public void Configure(EntityTypeBuilder<Trip> trip)
    {
        trip.HasOne<AppUser>().WithMany().HasForeignKey(t => t.RiderId).OnDelete(DeleteBehavior.Restrict);
    }
}
