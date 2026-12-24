using PocNet.Domain.Products;

namespace PocNet.Application.Products;

public sealed record CreateProductRequest(string Name, string? Description, decimal Price, int Stock);

public sealed record UpdateProductRequest(string Name, string? Description, decimal Price, int Stock);

public sealed record ProductDto(
    Guid Id,
    string Name,
    string? Description,
    decimal Price,
    int Stock,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc)
{
    public static ProductDto From(Product p) =>
        new(p.Id, p.Name, p.Description, p.Price, p.Stock, p.CreatedAtUtc, p.UpdatedAtUtc);
}

/// <summary>Column a product list can be ordered by. Ties are always broken by id.</summary>
public enum ProductSortField
{
    CreatedAt,
    Name,
    Price,
    Stock,
}

/// <summary>
/// Validated, normalized list criteria handed to the repository.
/// <see cref="Search"/> is already trimmed and null when no filter applies.
/// </summary>
public sealed record ProductListQuery(string? Search, ProductSortField SortBy, bool Descending)
{
    /// <summary>No filter, oldest first: the order the list endpoint has always used.</summary>
    public static ProductListQuery Default { get; } = new(null, ProductSortField.CreatedAt, false);
}
