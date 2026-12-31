using Microsoft.EntityFrameworkCore;
using PocNet.Application.Products;
using PocNet.Domain.Products;

namespace PocNet.Infrastructure.Persistence;

internal sealed class ProductRepository(AppDbContext db) : IProductRepository
{
    public Task<Product?> GetByIdAsync(Guid id, string ownerId, CancellationToken ct = default) =>
        db.Products.FirstOrDefaultAsync(p => p.Id == id && p.OwnerId == ownerId, ct);

    // Ties are broken by id: a stable, total ordering is required for deterministic paging.
    public async Task<IReadOnlyList<Product>> ListAsync(string ownerId, ProductListQuery query, int skip, int take, CancellationToken ct = default) =>
        await Order(Filter(OwnedBy(db.Products.AsNoTracking(), ownerId), query.Search), query)
            .ThenBy(p => p.Id)
            .Skip(skip).Take(take)
            .ToListAsync(ct);

    public Task<int> CountAsync(string ownerId, string? search, CancellationToken ct = default) =>
        Filter(OwnedBy(db.Products, ownerId), search).CountAsync(ct);

    // A single DELETE ... WHERE OwnerId = @owner AND Id IN (...): atomic, no load/save window, and the
    // affected row count is the number actually deleted. Runs immediately, outside SaveChangesAsync.
    public Task<int> DeleteOwnedByIdsAsync(string ownerId, IReadOnlyCollection<Guid> ids, CancellationToken ct = default) =>
        OwnedBy(db.Products, ownerId).Where(p => ids.Contains(p.Id)).ExecuteDeleteAsync(ct);

    private static IQueryable<Product> OwnedBy(IQueryable<Product> products, string ownerId) =>
        products.Where(p => p.OwnerId == ownerId);

    public void Add(Product product) => db.Products.Add(product);

    public void Remove(Product product) => db.Products.Remove(product);

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    // Case-insensitive substring match on name or description. LOWER(...) + Contains translates on
    // both Npgsql (strpos) and SQLite (instr); ILike is Npgsql-only and would break the test provider.
    private static IQueryable<Product> Filter(IQueryable<Product> products, string? search)
    {
        if (search is null)
            return products;

        var term = search.ToLowerInvariant();
        return products.Where(p =>
            p.Name.ToLower().Contains(term) ||
            (p.Description != null && p.Description.ToLower().Contains(term)));
    }

    private static IOrderedQueryable<Product> Order(IQueryable<Product> products, ProductListQuery query) =>
        (query.SortBy, query.Descending) switch
        {
            // Lowercased so "alpha" sorts before "Bravo" on binary collations (SQLite, Postgres on Alpine).
            (ProductSortField.Name, false) => products.OrderBy(p => p.Name.ToLower()),
            (ProductSortField.Name, true) => products.OrderByDescending(p => p.Name.ToLower()),
            (ProductSortField.Price, false) => products.OrderBy(p => p.Price),
            (ProductSortField.Price, true) => products.OrderByDescending(p => p.Price),
            (ProductSortField.Stock, false) => products.OrderBy(p => p.Stock),
            (ProductSortField.Stock, true) => products.OrderByDescending(p => p.Stock),
            (_, true) => products.OrderByDescending(p => p.CreatedAtUtc),
            _ => products.OrderBy(p => p.CreatedAtUtc),
        };
}
