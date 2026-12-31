using PocNet.Domain.Products;

namespace PocNet.Application.Products;

/// <summary>
/// Persistence port. Application defines it; Infrastructure implements it
/// (dependency inversion: the core never references EF Core).
/// Every read is scoped to one owner: another user's products are indistinguishable from missing ones.
/// </summary>
public interface IProductRepository
{
    /// <summary>Returns the product, or null when it does not exist or belongs to another owner.</summary>
    Task<Product?> GetByIdAsync(Guid id, string ownerId, CancellationToken ct = default);

    /// <summary>Keeps <paramref name="ownerId"/>'s products, filters by <see cref="ProductListQuery.Search"/>, orders, then pages.</summary>
    Task<IReadOnlyList<Product>> ListAsync(string ownerId, ProductListQuery query, int skip, int take, CancellationToken ct = default);

    /// <summary>Counts <paramref name="ownerId"/>'s products matching <paramref name="search"/> (null = all), using the same filter as <see cref="ListAsync"/>.</summary>
    Task<int> CountAsync(string ownerId, string? search, CancellationToken ct = default);

    /// <summary>
    /// Irreversibly deletes <paramref name="ownerId"/>'s products whose id is in <paramref name="ids"/>, immediately
    /// (not deferred to <see cref="SaveChangesAsync"/>). Missing and foreign ids are skipped. Returns the number deleted.
    /// </summary>
    Task<int> DeleteOwnedByIdsAsync(string ownerId, IReadOnlyCollection<Guid> ids, CancellationToken ct = default);
    void Add(Product product);
    void Remove(Product product);
    Task SaveChangesAsync(CancellationToken ct = default);
}
