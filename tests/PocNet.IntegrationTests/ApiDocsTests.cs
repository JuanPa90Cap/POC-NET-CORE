using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

public class ApiDocsEnabledTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly WebApplicationFactory<Program> _enabled;
    private readonly HttpClient _client;

    public ApiDocsEnabledTests()
    {
        _enabled = _factory.WithWebHostBuilder(b => b.UseSetting("ApiDocs:Enabled", "true"));
        _client = _enabled.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
    }

    public void Dispose()
    {
        _enabled.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task Root_redirects_to_scalar_ui()
    {
        var response = await _client.GetAsync("/");

        Assert.True(
            response.StatusCode is HttpStatusCode.Redirect or HttpStatusCode.Found or HttpStatusCode.MovedPermanently
                or HttpStatusCode.TemporaryRedirect or HttpStatusCode.PermanentRedirect,
            $"Expected a redirect, got {(int)response.StatusCode}.");
        Assert.NotNull(response.Headers.Location);
        Assert.Equal("/scalar/", response.Headers.Location!.OriginalString);
    }

    [Theory]
    [InlineData("/scalar")]
    [InlineData("/scalar/")]
    public async Task Scalar_ui_returns_html(string path)
    {
        // Follows redirects like a browser: Scalar canonicalizes /scalar to /scalar/.
        using var browser = _enabled.CreateClient();

        var response = await browser.GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task OpenApi_document_declares_bearer_scheme_and_products_path()
    {
        var response = await _client.GetAsync("/openapi/v1.json");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;

        var schemes = root.GetProperty("components").GetProperty("securitySchemes");
        var bearer = schemes.EnumerateObject().Single(p =>
            p.Value.GetProperty("type").GetString() == "http" &&
            string.Equals(p.Value.GetProperty("scheme").GetString(), "bearer", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("JWT", bearer.Value.GetProperty("bearerFormat").GetString());

        var paths = root.GetProperty("paths");
        Assert.True(paths.TryGetProperty("/api/products", out var products));
        Assert.False(paths.TryGetProperty("/", out _));

        // Protected operations require the bearer scheme; anonymous ones don't.
        var postSecurity = products.GetProperty("post").GetProperty("security");
        Assert.Contains(postSecurity.EnumerateArray(), r => r.TryGetProperty(bearer.Name, out _));
        Assert.False(products.GetProperty("get").TryGetProperty("security", out _));
    }
}

public class ApiDocsDisabledTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public ApiDocsDisabledTests() =>
        _client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    public void Dispose() => _factory.Dispose();

    [Theory]
    [InlineData("/")]
    [InlineData("/openapi/v1.json")]
    [InlineData("/scalar")]
    public async Task Docs_routes_return_404_when_disabled(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
