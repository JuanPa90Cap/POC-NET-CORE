using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

public class ProductsApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _anonymous;
    private HttpClient? _writer;

    public ProductsApiTests() => _anonymous = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    // Reads and writes require a bearer token and only see the caller's products, so every
    // request in a test goes through the same user (registered once per test).
    private async Task<HttpClient> WriterAsync() => _writer ??= await AuthHelper.CreateAuthenticatedClientAsync(_factory);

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

        var fetched = await (await WriterAsync()).GetFromJsonAsync<ProductDto>(response.Headers.Location);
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

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products");
        Assert.Equal(0, page?.TotalCount);
    }

    [Fact]
    public async Task Get_unknown_product_returns_404_problem()
    {
        var id = Guid.NewGuid();

        var response = await (await WriterAsync()).GetAsync($"/api/products/{id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal($"Product '{id}' was not found.", problem?.Detail);
    }

    [Fact]
    public async Task Sort_by_name_ignores_letter_case()
    {
        var writer = await WriterAsync();
        foreach (var name in new[] { "Charlie", "alpha", "Bravo" })
            (await writer.PostAsJsonAsync("/api/products", new CreateProductRequest(name, null, 1m, 1))).EnsureSuccessStatusCode();

        var asc = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?sort=name");
        var desc = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?sort=-name");

        Assert.Equal(["alpha", "Bravo", "Charlie"], asc!.Items.Select(p => p.Name));
        Assert.Equal(["Charlie", "Bravo", "alpha"], desc!.Items.Select(p => p.Name));
    }

    [Fact]
    public async Task Get_list_is_paged()
    {
        var writer = await WriterAsync();
        for (var i = 0; i < 3; i++)
            (await writer.PostAsJsonAsync("/api/products", new CreateProductRequest($"P{i}", null, 1m, 1))).EnsureSuccessStatusCode();

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?page=2&pageSize=2");

        Assert.NotNull(page);
        Assert.Equal(3, page.TotalCount);
        Assert.Single(page.Items);
    }

    [Fact]
    public async Task Get_list_with_invalid_page_size_returns_400()
    {
        var response = await (await WriterAsync()).GetAsync("/api/products?pageSize=500");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Page size must be between 1 and 100.", problem?.Detail);
    }

    private async Task<List<ProductDto>> SeedAsync(params CreateProductRequest[] requests)
    {
        var writer = await WriterAsync();
        var created = new List<ProductDto>();
        foreach (var request in requests)
        {
            var response = await writer.PostAsJsonAsync("/api/products", request);
            response.EnsureSuccessStatusCode();
            created.Add((await response.Content.ReadFromJsonAsync<ProductDto>())!);
        }
        return created;
    }

    [Fact]
    public async Task Get_list_without_search_or_sort_keeps_created_at_ascending_order()
    {
        var created = await SeedAsync(
            new CreateProductRequest("Zebra", null, 30m, 1),
            new CreateProductRequest("Apple", null, 10m, 3),
            new CreateProductRequest("Mango", null, 20m, 2));

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products");

        Assert.NotNull(page);
        Assert.Equal(1, page.Page);
        Assert.Equal(20, page.PageSize);
        Assert.Equal(3, page.TotalCount);
        Assert.Equal(created, page.Items);
        Assert.Equal(created.OrderBy(p => p.CreatedAtUtc).ThenBy(p => p.Id), page.Items);
    }

    [Fact]
    public async Task Get_list_search_filters_name_or_description_case_insensitively_and_counts_matches()
    {
        await SeedAsync(
            new CreateProductRequest("Red MOUSE", null, 10m, 1),
            new CreateProductRequest("Keyboard", "Ships with a mouse pad", 20m, 1),
            new CreateProductRequest("Monitor", "27 inch", 30m, 1));

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=%20mOuSe%20&pageSize=1");

        Assert.NotNull(page);
        Assert.Equal(2, page.TotalCount);
        Assert.Equal(["Red MOUSE"], page.Items.Select(p => p.Name));

        var second = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=mouse&page=2&pageSize=1");
        Assert.Equal(["Keyboard"], second?.Items.Select(p => p.Name));

        var all = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=%20%20");
        Assert.Equal(3, all?.TotalCount);

        var none = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=tablet");
        Assert.Equal(0, none?.TotalCount);
        Assert.Empty(none!.Items);
    }

    [Theory]
    [InlineData("-price", new[] { "Pricey", "Middle", "Cheap" })]
    [InlineData("price", new[] { "Cheap", "Middle", "Pricey" })]
    [InlineData("name", new[] { "Cheap", "Middle", "Pricey" })]
    [InlineData("-stock", new[] { "Cheap", "Middle", "Pricey" })]
    [InlineData("-createdAt", new[] { "Middle", "Pricey", "Cheap" })]
    public async Task Get_list_sort_orders_results(string sort, string[] expected)
    {
        await SeedAsync(
            new CreateProductRequest("Cheap", null, 5.50m, 30),
            new CreateProductRequest("Pricey", null, 120.25m, 10),
            new CreateProductRequest("Middle", null, 20m, 20));

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>($"/api/products?sort={sort}");

        Assert.Equal(expected, page?.Items.Select(p => p.Name));
    }

    [Fact]
    public async Task Get_list_sort_breaks_ties_by_id()
    {
        var created = await SeedAsync(
            new CreateProductRequest("A", null, 1m, 1),
            new CreateProductRequest("B", null, 1m, 1),
            new CreateProductRequest("C", null, 1m, 1));

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?sort=-price");

        Assert.Equal(created.OrderBy(p => p.Id).Select(p => p.Id), page?.Items.Select(p => p.Id));
    }

    [Theory]
    [InlineData("/api/products?sort=bogus", "Sort must be one of: name, -name, price, -price, stock, -stock, createdAt, -createdAt.")]
    [InlineData("/api/products?sort=Price", "Sort must be one of: name, -name, price, -price, stock, -stock, createdAt, -createdAt.")]
    [InlineData("/api/products?search=" + Search101, "Search cannot exceed 100 characters.")]
    public async Task Get_list_with_invalid_search_or_sort_returns_400_problem(string url, string detail)
    {
        await SeedAsync(new CreateProductRequest("Keep", null, 1m, 1));

        var response = await (await WriterAsync()).GetAsync(url);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal(400, problem?.Status);
        Assert.Equal(detail, problem?.Detail);

        var page = await (await WriterAsync()).GetFromJsonAsync<PagedResult<ProductDto>>("/api/products");
        Assert.Equal(1, page?.TotalCount);
    }

    private const string Search101 =
        "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    [Fact]
    public async Task Get_list_accepts_search_of_exactly_100_characters()
    {
        var response = await (await WriterAsync()).GetAsync("/api/products?search=" + Search101[..100]);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task OpenApi_document_declares_search_and_sort_query_parameters()
    {
        using var docs = _factory.WithWebHostBuilder(b => b.UseSetting("ApiDocs:Enabled", "true"));
        using var client = docs.CreateClient();

        using var doc = JsonDocument.Parse(await client.GetStringAsync("/openapi/v1.json"));
        var parameters = doc.RootElement.GetProperty("paths").GetProperty("/api/products").GetProperty("get").GetProperty("parameters");

        var query = parameters.EnumerateArray()
            .Where(p => p.GetProperty("in").GetString() == "query")
            .Select(p => p.GetProperty("name").GetString())
            .ToList();
        Assert.Contains("search", query);
        Assert.Contains("sort", query);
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
        Assert.Equal(HttpStatusCode.NotFound, (await (await WriterAsync()).GetAsync($"/api/products/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Health_endpoint_reports_healthy()
    {
        var response = await _anonymous.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync());
    }
}
