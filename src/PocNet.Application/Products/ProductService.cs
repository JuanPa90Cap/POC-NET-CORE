using PocNet.Application.Common;
using PocNet.Domain.Products;

namespace PocNet.Application.Products;

public interface IProductService
{
    Task<PagedResult<ProductDto>> ListAsync(int page, int pageSize, CancellationToken ct = default);
    Task<ProductDto> GetAsync(Guid id, CancellationToken ct = default);
    Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);
}

/// <summary>Product use cases. Orchestrates domain + persistence; holds no HTTP or EF concerns.</summary>
public sealed class ProductService(IProductRepository repository, TimeProvider clock) : IProductService
{
    public const int MaxPageSize = 100;

    public async Task<PagedResult<ProductDto>> ListAsync(int page, int pageSize, CancellationToken ct = default)
    {
        if (page < 1)
            throw new ValidationException("Page must be greater than or equal to 1.");
        if (pageSize is < 1 or > MaxPageSize)
            throw new ValidationException($"Page size must be between 1 and {MaxPageSize}.");

        var items = await repository.ListAsync((page - 1) * pageSize, pageSize, ct);
        var total = await repository.CountAsync(ct);
        return new PagedResult<ProductDto>(items.Select(ProductDto.From).ToList(), page, pageSize, total);
    }

    public async Task<ProductDto> GetAsync(Guid id, CancellationToken ct = default) =>
        ProductDto.From(await FindAsync(id, ct));

    public async Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        var product = Product.Create(request.Name, request.Description, request.Price, request.Stock, Now);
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

    private DateTime Now => clock.GetUtcNow().UtcDateTime;

    private async Task<Product> FindAsync(Guid id, CancellationToken ct) =>
        await repository.GetByIdAsync(id, ct) ?? throw new NotFoundException($"Product '{id}' was not found.");
}
