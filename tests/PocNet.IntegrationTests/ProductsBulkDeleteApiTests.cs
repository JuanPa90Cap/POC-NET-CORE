using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

/// <summary>POST /api/products/bulk-delete deletes the caller's products among the ids and ignores the rest.</summary>
public class ProductsBulkDeleteApiTests : IDisposable
{
    private const string Url = "/api/products/bulk-delete";
    private const string InvalidIdsMessage = "Ids must contain between 1 and 100 items.";

    private readonly ApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    private Task<HttpClient> UserAsync() => AuthHelper.CreateAuthenticatedClientAsync(_factory);

    private static async Task<ProductDto> CreateAsync(HttpClient client, string name)
    {
        var response = await client.PostAsJsonAsync("/api/products", new CreateProductRequest(name, null, 1m, 1));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private static async Task<List<Guid>> StoredIdsAsync(HttpClient client)
    {
        var page = await client.GetFromJsonAsync<PagedResult<ProductDto>>("/api/products?pageSize=100");
        return page!.Items.Select(p => p.Id).ToList();
    }

    private static async Task<BulkDeleteProductsResponse> DeleteManyOkAsync(HttpClient client, params Guid[] ids)
    {
        var response = await client.PostAsJsonAsync(Url, new BulkDeleteProductsRequest(ids));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<BulkDeleteProductsResponse>())!;
    }

    private static async Task AssertInvalidIdsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal(400, problem?.Status);
        Assert.Equal(InvalidIdsMessage, problem?.Detail);
    }

    [Fact]
    public async Task Deletes_owned_ids_and_returns_count()
    {
        var user = await UserAsync();
        var a = await CreateAsync(user, "A");
        var b = await CreateAsync(user, "B");
        var kept = await CreateAsync(user, "Kept");

        var result = await DeleteManyOkAsync(user, a.Id, b.Id);

        Assert.Equal(2, result.DeletedCount);
        Assert.Equal([kept.Id], await StoredIdsAsync(user));
        Assert.Equal(HttpStatusCode.NotFound, (await user.GetAsync($"/api/products/{a.Id}")).StatusCode);
    }

    [Fact]
    public async Task Ignores_unknown_ids()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");

        var result = await DeleteManyOkAsync(user, Guid.NewGuid(), own.Id, Guid.NewGuid());

        Assert.Equal(1, result.DeletedCount);
        Assert.Empty(await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Ignores_foreign_ids_and_leaves_the_other_users_product_unchanged()
    {
        var user = await UserAsync();
        var other = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var foreign = await CreateAsync(other, "Foreign");

        var result = await DeleteManyOkAsync(user, own.Id, foreign.Id);

        Assert.Equal(1, result.DeletedCount);
        Assert.Empty(await StoredIdsAsync(user));
        Assert.Equal(foreign, await other.GetFromJsonAsync<ProductDto>($"/api/products/{foreign.Id}"));
    }

    [Fact]
    public async Task Only_foreign_ids_returns_zero()
    {
        var user = await UserAsync();
        var other = await UserAsync();
        var foreign = await CreateAsync(other, "Foreign");

        var result = await DeleteManyOkAsync(user, foreign.Id);

        Assert.Equal(0, result.DeletedCount);
        Assert.Equal([foreign.Id], await StoredIdsAsync(other));
    }

    [Fact]
    public async Task Duplicate_ids_count_once()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var kept = await CreateAsync(user, "Kept");

        var result = await DeleteManyOkAsync(user, own.Id, own.Id, own.Id);

        Assert.Equal(1, result.DeletedCount);
        Assert.Equal([kept.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Empty_ids_returns_400_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");

        var response = await user.PostAsJsonAsync(Url, new BulkDeleteProductsRequest([]));

        await AssertInvalidIdsAsync(response);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task More_than_100_ids_returns_400_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var ids = Enumerable.Range(0, 100).Select(_ => Guid.NewGuid()).Append(own.Id).ToList();

        var response = await user.PostAsJsonAsync(Url, new BulkDeleteProductsRequest(ids));

        await AssertInvalidIdsAsync(response);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Exactly_100_ids_is_accepted()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var ids = Enumerable.Range(0, 99).Select(_ => Guid.NewGuid()).Append(own.Id).ToArray();

        var result = await DeleteManyOkAsync(user, ids);

        Assert.Equal(1, result.DeletedCount);
        Assert.Empty(await StoredIdsAsync(user));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("{}")]
    [InlineData("{\"ids\":null}")]
    public async Task Missing_body_or_ids_returns_400_and_deletes_nothing(string? body)
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        using var content = new StringContent(body ?? "", Encoding.UTF8, "application/json");

        var response = await user.PostAsync(Url, content);

        await AssertInvalidIdsAsync(response);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Without_token_returns_401_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var anonymous = _factory.CreateClient();

        var response = await anonymous.PostAsJsonAsync(Url, new BulkDeleteProductsRequest([own.Id]));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains(response.Headers.WwwAuthenticate, h => h.Scheme == "Bearer");
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Invalid_token_returns_401_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var bad = _factory.CreateClient();
        bad.DefaultRequestHeaders.Authorization = new("Bearer", "invalid.token.value");

        var response = await bad.PostAsJsonAsync(Url, new BulkDeleteProductsRequest([own.Id]));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    // The limit counts ids as sent, duplicates included.
    [Fact]
    public async Task More_than_100_duplicate_owned_ids_returns_400_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");

        var response = await user.PostAsJsonAsync(Url, new BulkDeleteProductsRequest(Enumerable.Repeat(own.Id, 101).ToList()));

        await AssertInvalidIdsAsync(response);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task Malformed_id_returns_400_and_deletes_nothing()
    {
        var user = await UserAsync();
        var own = await CreateAsync(user, "Own");
        using var content = new StringContent($"{{\"ids\":[\"{own.Id}\",\"not-a-guid\"]}}", Encoding.UTF8, "application/json");

        var response = await user.PostAsync(Url, content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([own.Id], await StoredIdsAsync(user));
    }

    [Fact]
    public async Task OpenApi_documents_bulk_delete_with_bearer_scheme_and_responses()
    {
        using var enabled = _factory.WithWebHostBuilder(b => b.UseSetting("ApiDocs:Enabled", "true"));
        using var client = enabled.CreateClient();

        using var doc = JsonDocument.Parse(await client.GetStringAsync("/openapi/v1.json"));
        var root = doc.RootElement;
        var operation = root.GetProperty("paths").GetProperty(Url).GetProperty("post");

        var bearer = root.GetProperty("components").GetProperty("securitySchemes").EnumerateObject()
            .Single(p => string.Equals(p.Value.GetProperty("scheme").GetString(), "bearer", StringComparison.OrdinalIgnoreCase));
        Assert.Contains(operation.GetProperty("security").EnumerateArray(), r => r.TryGetProperty(bearer.Name, out _));
        var responses = operation.GetProperty("responses");
        Assert.True(responses.TryGetProperty("200", out _));
        Assert.True(responses.TryGetProperty("400", out _));
        Assert.True(responses.TryGetProperty("401", out _));
    }

    [Fact]
    public async Task Single_delete_still_returns_204_and_404_for_foreign()
    {
        var user = await UserAsync();
        var other = await UserAsync();
        var own = await CreateAsync(user, "Own");
        var foreign = await CreateAsync(other, "Foreign");

        Assert.Equal(HttpStatusCode.NoContent, (await user.DeleteAsync($"/api/products/{own.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await user.DeleteAsync($"/api/products/{foreign.Id}")).StatusCode);
        Assert.Equal([foreign.Id], await StoredIdsAsync(other));
    }
}
