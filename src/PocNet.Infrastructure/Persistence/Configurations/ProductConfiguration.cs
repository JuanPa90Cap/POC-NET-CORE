using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PocNet.Domain.Products;
using PocNet.Infrastructure.Identity;

namespace PocNet.Infrastructure.Persistence.Configurations;

/// <summary>Fluent mapping keeps persistence attributes out of the domain model.</summary>
internal sealed class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("products");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.Name).HasMaxLength(Product.NameMaxLength).IsRequired();
        builder.Property(p => p.Description).HasMaxLength(Product.DescriptionMaxLength);
        builder.Property(p => p.Price).HasPrecision(18, 2);
        builder.Property(p => p.Stock).IsRequired();
        builder.Property(p => p.CreatedAtUtc).IsRequired();
        builder.HasIndex(p => p.Name);

        // Owner = Identity user id. No max length, matching AspNetUsers.Id (text) so the FK columns agree.
        // Deleting a user deletes their products; no navigation keeps Identity out of the domain.
        builder.Property(p => p.OwnerId).IsRequired();
        builder.HasIndex(p => p.OwnerId);
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.OwnerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
