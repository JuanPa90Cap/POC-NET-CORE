using PocNet.Domain.Products;

namespace PocNet.Application.Products;

/// <summary>
/// Persistence port. Application defines it; Infrastructure implements it
/// (dependency inversion: the core never references EF Core).
/// </summary>
public interface IProductRepository
{
    Task<Product?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Product>> ListAsync(int skip, int take, CancellationToken ct = default);
    Task<int> CountAsync(CancellationToken ct = default);
    void Add(Product product);
    void Remove(Product product);
    Task SaveChangesAsync(CancellationToken ct = default);
}
