using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using PocNet.Application.Auth;
using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.Infrastructure.Persistence;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

/// <summary>Every product belongs to the user who created it; nobody else can see or change it.</summary>
public class ProductOwnershipApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _anonymous;

    public ProductOwnershipApiTests() => _anonymous = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    private Task<HttpClient> UserAsync() => AuthHelper.CreateAuthenticatedClientAsync(_factory);

    private static async Task<ProductDto> CreateAsync(HttpClient client, CreateProductRequest request)
    {
        var response = await client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private int StoredProductCount()
    {
        using var scope = _factory.Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<AppDbContext>().Products.Count();
    }

    [Theory]
    [InlineData("/api/products")]
    [InlineData("/api/products?search=mouse&sort=-price")]
    [InlineData("/api/products/00000000-0000-0000-0000-000000000001")]
    public async Task Anonymous_reads_return_401(string url)
    {
        var owner = await UserAsync();
        var created = await CreateAsync(owner, new CreateProductRequest("Mouse", null, 1m, 1));

        var list = await _anonymous.GetAsync(url);
        var byId = await _anonymous.GetAsync($"/api/products/{created.Id}");

        Assert.Equal(HttpStatusCode.Unauthorized, list.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, byId.StatusCode);
        Assert.Contains(byId.Headers.WwwAuthenticate, h => h.Scheme == "Bearer");
        Assert.Equal(created, await owner.GetFromJsonAsync<ProductDto>($"/api/products/{created.Id}"));
    }

    [Fact]
    public async Task List_count_search_and_sort_only_consider_the_current_users_products()
    {
        var a = await UserAsync();
        var b = await UserAsync();
        await CreateAsync(a, new CreateProductRequest("Zeta mouse", null, 30m, 1));
        await CreateAsync(a, new CreateProductRequest("Alpha keyboard", "with mouse pad", 10m, 3));
        await CreateAsync(a, new CreateProductRequest("Monitor", null, 20m, 2));

        var bPage = await b.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products");
        Assert.Equal(0, bPage!.TotalCount);
        Assert.Empty(bPage.Items);

        var bOwn = await CreateAsync(b, new CreateProductRequest("Beta mouse", null, 99m, 9));

        var aPage = await a.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?sort=name");
        Assert.Equal(3, aPage!.TotalCount);
        Assert.Equal(["Alpha keyboard", "Monitor", "Zeta mouse"], aPage.Items.Select(p => p.Name));

        var aSearch = await a.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=mouse&sort=-price&pageSize=1");
        Assert.Equal(2, aSearch!.TotalCount);
        Assert.Equal(["Zeta mouse"], aSearch.Items.Select(p => p.Name));

        var bSearch = await b.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=mouse&sort=name");
        Assert.Equal(1, bSearch!.TotalCount);
        Assert.Equal([bOwn], bSearch.Items);

        var bNoMatch = await b.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?search=keyboard");
        Assert.Equal(0, bNoMatch!.TotalCount);
        Assert.Empty(bNoMatch.Items);
    }

    [Fact]
    public async Task Another_users_product_returns_same_404_as_unknown_id_and_stays_unchanged()
    {
        var a = await UserAsync();
        var b = await UserAsync();
        var original = await CreateAsync(a, new CreateProductRequest("Desk", "Oak", 150m, 4));
        var unknownId = Guid.NewGuid();
        var update = new UpdateProductRequest("Hijacked", null, 0m, 0);

        foreach (var (foreign, unknown) in new[]
        {
            (await b.GetAsync($"/api/products/{original.Id}"), await b.GetAsync($"/api/products/{unknownId}")),
            (await b.PutAsJsonAsync($"/api/products/{original.Id}", update), await b.PutAsJsonAsync($"/api/products/{unknownId}", update)),
            (await b.DeleteAsync($"/api/products/{original.Id}"), await b.DeleteAsync($"/api/products/{unknownId}")),
        })
        {
            Assert.Equal(HttpStatusCode.NotFound, foreign.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
            Assert.Equal("application/problem+json", foreign.Content.Headers.ContentType?.MediaType);
            var foreignProblem = await foreign.Content.ReadFromJsonAsync<ProblemDetails>();
            var unknownProblem = await unknown.Content.ReadFromJsonAsync<ProblemDetails>();
            Assert.Equal(404, foreignProblem?.Status);
            Assert.Equal(unknownProblem?.Status, foreignProblem?.Status);
            Assert.Equal(unknownProblem?.Title, foreignProblem?.Title);
            Assert.Equal(unknownProblem?.Type, foreignProblem?.Type);
            Assert.Equal($"Product '{original.Id}' was not found.", foreignProblem?.Detail);
            Assert.Equal($"Product '{unknownId}' was not found.", unknownProblem?.Detail);
        }

        Assert.Equal(original, await a.GetFromJsonAsync<ProductDto>($"/api/products/{original.Id}"));
        Assert.Equal(1, StoredProductCount());
    }

    [Fact]
    public async Task Post_sets_owner_from_token_and_ignores_owner_id_in_body()
    {
        var a = await UserAsync();
        var b = await UserAsync();
        var aId = (await a.GetFromJsonAsync<CurrentUserResponse>("/api/auth/me"))!.UserId;
        var bId = (await b.GetFromJsonAsync<CurrentUserResponse>("/api/auth/me"))!.UserId;

        var response = await a.PostAsJsonAsync("/api/products",
            new { name = "Lamp", description = (string?)null, price = 5m, stock = 1, ownerId = bId });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = (await response.Content.ReadFromJsonAsync<ProductDto>())!;
        Assert.Equal(created, await a.GetFromJsonAsync<ProductDto>($"/api/products/{created.Id}"));
        Assert.Equal(HttpStatusCode.NotFound, (await b.GetAsync($"/api/products/{created.Id}")).StatusCode);
        Assert.Equal(0, (await b.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products"))!.TotalCount);

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var storedOwner = await db.Products.Where(p => p.Id == created.Id)
            .Select(p => EF.Property<string>(p, "OwnerId")).SingleAsync();
        Assert.Equal(aId, storedOwner);
    }
}
