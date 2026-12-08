using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Wassal.Data.Configurations;

public class PlaceConfiguration : IEntityTypeConfiguration<Place>
{
    public void Configure(EntityTypeBuilder<Place> place)
    {
        place.Property(p => p.Id).ValueGeneratedNever(); // the graph's matrix index, set by the seeder
        place.Property(p => p.Name).HasMaxLength(40);
    }
}
