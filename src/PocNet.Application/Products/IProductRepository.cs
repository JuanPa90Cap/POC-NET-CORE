using PocNet.Domain.Products;

namespace PocNet.Application.Products;

/// <summary>
/// Persistence port. Application defines it; Infrastructure implements it
/// (dependency inversion: the core never references EF Core).
/// </summary>
public interface IProductRepository
{
    Task<Product?> GetByIdAsync(Guid id, CancellationToken ct = default);
    /// <summary>Filters by <see cref="ProductListQuery.Search"/>, orders, then pages.</summary>
    Task<IReadOnlyList<Product>> ListAsync(ProductListQuery query, int skip, int take, CancellationToken ct = default);

    /// <summary>Counts products matching <paramref name="search"/> (null = all), using the same filter as <see cref="ListAsync"/>.</summary>
    Task<int> CountAsync(string? search, CancellationToken ct = default);
    void Add(Product product);
    void Remove(Product product);
    Task SaveChangesAsync(CancellationToken ct = default);
}
