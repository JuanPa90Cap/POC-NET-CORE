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
