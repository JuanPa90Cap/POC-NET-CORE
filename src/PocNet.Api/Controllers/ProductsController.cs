using System.ComponentModel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using PocNet.Application.Common;
using PocNet.Application.Products;

namespace PocNet.Api.Controllers;

/// <summary>
/// Thin HTTP adapter: maps routes and status codes to use cases.
/// Errors are thrown by lower layers and translated by <see cref="Errors.ApiExceptionHandler"/>.
/// Every endpoint requires a valid bearer token and acts only on the caller's own products;
/// another user's product is reported as 404, exactly like a nonexistent id.
/// </summary>
[ApiController]
[Authorize]
[Route("api/products")]
[Produces("application/json")]
public sealed class ProductsController(IProductService products) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PagedResult<ProductDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<PagedResult<ProductDto>> List(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery, Description("Case-insensitive match on name or description; trimmed, max 100 characters.")] string? search = null,
        [FromQuery, Description("One of: name, -name, price, -price, stock, -stock, createdAt, -createdAt (- = descending). Default createdAt.")] string? sort = null,
        CancellationToken ct = default) =>
        products.ListAsync(page, pageSize, search, sort, ct);

    [HttpGet("{id:guid}", Name = nameof(GetById))]
    [ProducesResponseType<ProductDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ProductDto> GetById(Guid id, CancellationToken ct) => products.GetAsync(id, ct);

    [HttpPost]
    [ProducesResponseType<ProductDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ProductDto>> Create(CreateProductRequest request, CancellationToken ct)
    {
        var created = await products.CreateAsync(request, ct);
        return CreatedAtRoute(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType<ProductDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ProductDto> Update(Guid id, UpdateProductRequest request, CancellationToken ct) =>
        products.UpdateAsync(id, request, ct);

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await products.DeleteAsync(id, ct);
        return NoContent();
    }

    /// <summary>
    /// Deletes the caller's products among <c>ids</c> (1 to 100). Missing or foreign ids are ignored and
    /// duplicates count once. An empty body is let through so the service rejects it with the same message.
    /// </summary>
    [HttpPost("bulk-delete")]
    [ProducesResponseType<BulkDeleteProductsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<BulkDeleteProductsResponse> BulkDelete(
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] BulkDeleteProductsRequest? request,
        CancellationToken ct) =>
        products.DeleteManyAsync(request?.Ids, ct);
}
