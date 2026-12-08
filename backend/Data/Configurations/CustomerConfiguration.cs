using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Wassal.Data.Configurations;

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> customer)
    {
        customer.Property(c => c.Name).HasMaxLength(60);
        customer.Property(c => c.Phone).HasMaxLength(15);
        customer.HasIndex(c => c.Phone).IsUnique();
        customer.Property(c => c.Address).IsRequired();
        customer.Property(c => c.Address).HasMaxLength(200);
        customer.HasOne<Place>().WithMany().HasForeignKey(c => c.PlaceId).OnDelete(DeleteBehavior.Restrict);
    }
}
