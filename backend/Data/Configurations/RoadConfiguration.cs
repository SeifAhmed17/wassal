using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Wassal.Data.Configurations;

public class RoadConfiguration : IEntityTypeConfiguration<Road>
{
    public void Configure(EntityTypeBuilder<Road> road)
    {
        road.HasOne<Place>().WithMany().HasForeignKey(r => r.FromPlaceId).OnDelete(DeleteBehavior.Restrict);
        road.HasOne<Place>().WithMany().HasForeignKey(r => r.ToPlaceId).OnDelete(DeleteBehavior.Restrict);
    }
}
