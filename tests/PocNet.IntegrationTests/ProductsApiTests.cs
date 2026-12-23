using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

public class ProductsApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public ProductsApiTests() => _client = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    // Overridden by the authenticated subclass; anonymous here so REST behavior is tested on its own.
    protected virtual Task<HttpClient> WriterAsync() => Task.FromResult(_client);

    protected HttpClient Client => _client;
    protected ApiFactory Factory => _factory;

    [Fact]
    public async Task Post_creates_product_and_returns_201_with_location()
    {
        var writer = await WriterAsync();

        var response = await writer.PostAsJsonAsync("/api/products", new CreateProductRequest("Keyboard", "Mech", 49.99m, 10));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(created);
        Assert.Equal("Keyboard", created.Name);
        Assert.Equal($"/api/products/{created.Id}", response.Headers.Location?.AbsolutePath);

        var fetched = await _client.GetFromJsonAsync<ProductDto>(response.Headers.Location);
        Assert.Equal(created, fetched);
    }

    [Fact]
    public async Task Post_with_invalid_product_returns_400_problem_and_stores_nothing()
    {
        var writer = await WriterAsync();

        var response = await writer.PostAsJsonAsync("/api/products", new CreateProductRequest("Bad", null, -1m, 0));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Price cannot be negative.", problem?.Detail);

        var page = await _client.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products");
        Assert.Equal(0, page?.TotalCount);
    }

    [Fact]
    public async Task Get_unknown_product_returns_404_problem()
    {
        var id = Guid.NewGuid();

        var response = await _client.GetAsync($"/api/products/{id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal($"Product '{id}' was not found.", problem?.Detail);
    }

    [Fact]
    public async Task Get_list_is_paged()
    {
        var writer = await WriterAsync();
        for (var i = 0; i < 3; i++)
            (await writer.PostAsJsonAsync("/api/products", new CreateProductRequest($"P{i}", null, 1m, 1))).EnsureSuccessStatusCode();

        var page = await _client.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?page=2&pageSize=2");

        Assert.NotNull(page);
        Assert.Equal(3, page.TotalCount);
        Assert.Single(page.Items);
    }

    [Fact]
    public async Task Get_list_with_invalid_page_size_returns_400()
    {
        var response = await _client.GetAsync("/api/products?pageSize=500");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Page size must be between 1 and 100.", problem?.Detail);
    }

    [Fact]
    public async Task Put_updates_and_delete_removes_product()
    {
        var writer = await WriterAsync();
        var created = await (await writer.PostAsJsonAsync("/api/products", new CreateProductRequest("Mouse", null, 10m, 1)))
            .Content.ReadFromJsonAsync<ProductDto>();

        var put = await writer.PutAsJsonAsync($"/api/products/{created!.Id}", new UpdateProductRequest("Mouse Pro", null, 20m, 2));
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.Equal("Mouse Pro", (await put.Content.ReadFromJsonAsync<ProductDto>())?.Name);

        var delete = await writer.DeleteAsync($"/api/products/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/products/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Health_endpoint_reports_healthy()
    {
        var response = await _client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync());
    }
}
