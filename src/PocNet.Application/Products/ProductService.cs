using PocNet.Application.Abstractions;
using PocNet.Application.Common;
using PocNet.Domain.Products;

namespace PocNet.Application.Products;

public interface IProductService
{
    Task<PagedResult<ProductDto>> ListAsync(
        int page, int pageSize, string? search = null, string? sort = null, CancellationToken ct = default);
    Task<ProductDto> GetAsync(Guid id, CancellationToken ct = default);
    Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);
    Task<BulkDeleteProductsResponse> DeleteManyAsync(IReadOnlyList<Guid>? ids, CancellationToken ct = default);
}

/// <summary>
/// Product use cases. Orchestrates domain + persistence; holds no HTTP or EF concerns.
/// Every operation is scoped to the current user: products are created for them and only theirs are visible.
/// </summary>
public sealed class ProductService(IProductRepository repository, TimeProvider clock, ICurrentUser currentUser) : IProductService
{
    public const int MaxPageSize = 100;
    public const int MaxSearchLength = 100;
    public const int MaxBulkDeleteIds = MaxPageSize;

    // Accepted sort tokens, in the order the error message lists them. Matching is exact (case-sensitive).
    private static readonly (string Token, ProductSortField Field, bool Descending)[] SortTokens =
    [
        ("name", ProductSortField.Name, false),
        ("-name", ProductSortField.Name, true),
        ("price", ProductSortField.Price, false),
        ("-price", ProductSortField.Price, true),
        ("stock", ProductSortField.Stock, false),
        ("-stock", ProductSortField.Stock, true),
        ("createdAt", ProductSortField.CreatedAt, false),
        ("-createdAt", ProductSortField.CreatedAt, true),
    ];

    private static readonly string InvalidSortMessage =
        $"Sort must be one of: {string.Join(", ", SortTokens.Select(t => t.Token))}.";

    public async Task<PagedResult<ProductDto>> ListAsync(
        int page, int pageSize, string? search = null, string? sort = null, CancellationToken ct = default)
    {
        if (page < 1)
            throw new ValidationException("Page must be greater than or equal to 1.");
        if (pageSize is < 1 or > MaxPageSize)
            throw new ValidationException($"Page size must be between 1 and {MaxPageSize}.");

        var query = ToQuery(search, sort);
        var ownerId = currentUser.UserId;
        var items = await repository.ListAsync(ownerId, query, (page - 1) * pageSize, pageSize, ct);
        var total = await repository.CountAsync(ownerId, query.Search, ct);
        return new PagedResult<ProductDto>(items.Select(ProductDto.From).ToList(), page, pageSize, total);
    }

    public async Task<ProductDto> GetAsync(Guid id, CancellationToken ct = default) =>
        ProductDto.From(await FindAsync(id, ct));

    public async Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        var product = Product.Create(currentUser.UserId, request.Name, request.Description, request.Price, request.Stock, Now);
        repository.Add(product);
        await repository.SaveChangesAsync(ct);
        return ProductDto.From(product);
    }

    public async Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default)
    {
        var product = await FindAsync(id, ct);
        product.Update(request.Name, request.Description, request.Price, request.Stock, Now);
        await repository.SaveChangesAsync(ct);
        return ProductDto.From(product);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var product = await FindAsync(id, ct);
        repository.Remove(product);
        await repository.SaveChangesAsync(ct);
    }

    // The limit applies to the list as sent (duplicates included). Missing and foreign ids are skipped
    // silently, so the count is the only signal and cannot be used to probe other users' ids.
    public async Task<BulkDeleteProductsResponse> DeleteManyAsync(IReadOnlyList<Guid>? ids, CancellationToken ct = default)
    {
        if (ids is null || ids.Count is < 1 or > MaxBulkDeleteIds)
            throw new ValidationException($"Ids must contain between 1 and {MaxBulkDeleteIds} items.");

        var owned = await repository.ListOwnedByIdsAsync(currentUser.UserId, ids.Distinct().ToList(), ct);
        if (owned.Count == 0)
            return new BulkDeleteProductsResponse(0);

        foreach (var product in owned)
            repository.Remove(product);
        await repository.SaveChangesAsync(ct);
        return new BulkDeleteProductsResponse(owned.Count);
    }

    // Omitted or blank search/sort fall back to ProductListQuery.Default (no filter, createdAt ascending).
    private static ProductListQuery ToQuery(string? search, string? sort)
    {
        var term = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        if (term?.Length > MaxSearchLength)
            throw new ValidationException($"Search cannot exceed {MaxSearchLength} characters.");

        if (string.IsNullOrEmpty(sort))
            return ProductListQuery.Default with { Search = term };

        foreach (var (token, field, descending) in SortTokens)
            if (string.Equals(token, sort, StringComparison.Ordinal))
                return new ProductListQuery(term, field, descending);

        throw new ValidationException(InvalidSortMessage);
    }

    private DateTime Now => clock.GetUtcNow().UtcDateTime;

    // Another user's product gets the same NotFoundException as a missing one, so ids cannot be probed.
    private async Task<Product> FindAsync(Guid id, CancellationToken ct) =>
        await repository.GetByIdAsync(id, currentUser.UserId, ct)
            ?? throw new NotFoundException($"Product '{id}' was not found.");
}
