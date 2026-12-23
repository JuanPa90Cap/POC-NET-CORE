using Microsoft.EntityFrameworkCore;
using PocNet.Application.Products;
using PocNet.Domain.Products;

namespace PocNet.Infrastructure.Persistence;

internal sealed class ProductRepository(AppDbContext db) : IProductRepository
{
    public Task<Product?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);

    // Stable ordering is required for deterministic paging.
    public async Task<IReadOnlyList<Product>> ListAsync(int skip, int take, CancellationToken ct = default) =>
        await db.Products.AsNoTracking()
            .OrderBy(p => p.CreatedAtUtc).ThenBy(p => p.Id)
            .Skip(skip).Take(take)
            .ToListAsync(ct);

    public Task<int> CountAsync(CancellationToken ct = default) => db.Products.CountAsync(ct);

    public void Add(Product product) => db.Products.Add(product);

    public void Remove(Product product) => db.Products.Remove(product);

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
