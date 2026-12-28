using PocNet.Domain.Common;

namespace PocNet.Domain.Products;

/// <summary>
/// Aggregate root. State changes only through methods that enforce invariants,
/// so an invalid Product can never exist in memory or be persisted.
/// </summary>
public sealed class Product
{
    public const int NameMaxLength = 200;
    public const int DescriptionMaxLength = 2000;

    public Guid Id { get; private set; }

    /// <summary>Id of the user who created the product. Set once on creation; never changes.</summary>
    public string OwnerId { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public decimal Price { get; private set; }
    public int Stock { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }
    public DateTime? UpdatedAtUtc { get; private set; }

    // Required by EF Core for materialization.
    private Product() { }

    public static Product Create(string ownerId, string name, string? description, decimal price, int stock, DateTime nowUtc)
    {
        if (string.IsNullOrWhiteSpace(ownerId))
            throw new DomainException("Product owner is required.");

        var product = new Product { Id = Guid.NewGuid(), OwnerId = ownerId, CreatedAtUtc = nowUtc };
        product.Apply(name, description, price, stock);
        return product;
    }

    public void Update(string name, string? description, decimal price, int stock, DateTime nowUtc)
    {
        Apply(name, description, price, stock);
        UpdatedAtUtc = nowUtc;
    }

    // Validate everything first, then assign, so a failed update leaves the entity untouched.
    private void Apply(string name, string? description, decimal price, int stock)
    {
        var normalizedName = name?.Trim() ?? string.Empty;
        var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();

        if (normalizedName.Length == 0)
            throw new DomainException("Product name is required.");
        if (normalizedName.Length > NameMaxLength)
            throw new DomainException($"Product name cannot exceed {NameMaxLength} characters.");
        if (normalizedDescription?.Length > DescriptionMaxLength)
            throw new DomainException($"Product description cannot exceed {DescriptionMaxLength} characters.");
        if (price < 0)
            throw new DomainException("Price cannot be negative.");
        if (stock < 0)
            throw new DomainException("Stock cannot be negative.");

        Name = normalizedName;
        Description = normalizedDescription;
        Price = price;
        Stock = stock;
    }
}
