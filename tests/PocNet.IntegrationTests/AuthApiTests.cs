using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using PocNet.Application.Auth;
using Microsoft.Extensions.DependencyInjection;
using PocNet.Application.Products;
using PocNet.Infrastructure.Persistence;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

public class AuthApiTests : IDisposable
{
    private const string InvalidCredentials = "Invalid email or password.";

    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public AuthApiTests() => _client = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Register_returns_bearer_token_with_expected_claims()
    {
        var auth = await AuthHelper.RegisterAsync(_client, "ana@example.com");

        Assert.Equal("Bearer", auth.TokenType);
        Assert.True(auth.ExpiresAtUtc > DateTime.UtcNow);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(auth.AccessToken);
        Assert.Equal("pocnet-tests", jwt.Issuer);
        Assert.Contains("pocnet-tests", jwt.Audiences);
        Assert.Equal("ana@example.com", jwt.Claims.Single(c => c.Type == "email").Value);
    }

    [Fact]
    public async Task Register_duplicate_email_returns_409_and_keeps_original_password()
    {
        await AuthHelper.RegisterAsync(_client, "dup@example.com");

        var response = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequest("dup@example.com", "Other!Passw0rd"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("Email is already registered.", (await response.Content.ReadFromJsonAsync<ProblemDetails>())?.Detail);
        var login = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest("dup@example.com", AuthHelper.Password));
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [Fact]
    public async Task Register_weak_password_returns_400_and_creates_no_user()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequest("weak@example.com", "short"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Passwords must be at least 8 characters.", (await response.Content.ReadFromJsonAsync<ProblemDetails>())?.Detail);
        var login = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest("weak@example.com", "short"));
        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);
    }

    [Fact]
    public async Task Login_with_valid_credentials_returns_token()
    {
        await AuthHelper.RegisterAsync(_client, "bob@example.com");

        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest("bob@example.com", AuthHelper.Password));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.False(string.IsNullOrWhiteSpace(auth?.AccessToken));
    }

    [Theory]
    [InlineData("carl@example.com", "Wrong!Passw0rd")]
    [InlineData("nobody@example.com", AuthHelper.Password)]
    public async Task Login_with_bad_credentials_returns_same_401_for_unknown_user_and_wrong_password(string email, string password)
    {
        await AuthHelper.RegisterAsync(_client, "carl@example.com");

        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(InvalidCredentials, (await response.Content.ReadFromJsonAsync<ProblemDetails>())?.Detail);
    }

    [Fact]
    public async Task Login_is_locked_out_after_five_failed_attempts()
    {
        await AuthHelper.RegisterAsync(_client, "lock@example.com");
        for (var i = 0; i < 5; i++)
            await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest("lock@example.com", "Wrong!Passw0rd"));

        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest("lock@example.com", AuthHelper.Password));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(InvalidCredentials, (await response.Content.ReadFromJsonAsync<ProblemDetails>())?.Detail);
    }

    [Fact]
    public async Task Me_requires_token_and_returns_current_user()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/auth/me")).StatusCode);

        var authed = await AuthHelper.CreateAuthenticatedClientAsync(_factory, "me@example.com");
        var me = await authed.GetFromJsonAsync<CurrentUserResponse>("/api/auth/me");

        Assert.Equal("me@example.com", me?.Email);
        Assert.False(string.IsNullOrWhiteSpace(me?.UserId));
    }

    [Fact]
    public async Task Product_writes_require_token_and_store_nothing_when_rejected()
    {
        var create = await _client.PostAsJsonAsync("/api/products", new CreateProductRequest("X", null, 1m, 1));
        var update = await _client.PutAsJsonAsync($"/api/products/{Guid.NewGuid()}", new UpdateProductRequest("X", null, 1m, 1));
        var delete = await _client.DeleteAsync($"/api/products/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.Unauthorized, create.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, update.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, delete.StatusCode);
        Assert.Equal(0, StoredProductCount());
    }

    [Fact]
    public async Task Token_signed_with_another_key_is_rejected()
    {
        var forged = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: "pocnet-tests",
            audience: "pocnet-tests",
            claims: [new("sub", "attacker")],
            expires: DateTime.UtcNow.AddMinutes(5),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes("another-signing-key-that-is-32-bytes-long!!")),
                SecurityAlgorithms.HmacSha256)));
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", forged);

        var response = await _client.PostAsJsonAsync("/api/products", new CreateProductRequest("X", null, 1m, 1));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("other-issuer", "pocnet-tests")]
    [InlineData("pocnet-tests", "other-audience")]
    public async Task Token_with_wrong_issuer_or_audience_is_rejected(string issuer, string audience)
    {
        var token = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: [new("sub", "someone")],
            expires: DateTime.UtcNow.AddMinutes(5),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ApiFactory.JwtSigningKey)),
                SecurityAlgorithms.HmacSha256)));
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Unsigned_alg_none_token_is_rejected_and_stores_nothing()
    {
        var unsigned = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            "pocnet-tests", "pocnet-tests", [new("sub", "x")], expires: DateTime.UtcNow.AddMinutes(5)));
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", unsigned);

        var response = await _client.PostAsJsonAsync("/api/products", new CreateProductRequest("X", null, 1m, 1));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(0, StoredProductCount());
    }

    [Fact]
    public async Task Valid_token_without_sub_is_rejected_and_stores_nothing()
    {
        // Signed with the real key, so authentication succeeds; ownership must still fail closed.
        var token = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: "pocnet-tests",
            audience: "pocnet-tests",
            claims: [new("email", "nosub@example.com")],
            expires: DateTime.UtcNow.AddMinutes(5),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ApiFactory.JwtSigningKey)),
                SecurityAlgorithms.HmacSha256)));
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var list = await _client.GetAsync("/api/products");
        var create = await _client.PostAsJsonAsync("/api/products", new CreateProductRequest("X", null, 1m, 1));

        Assert.Equal(HttpStatusCode.Unauthorized, list.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, create.StatusCode);
        Assert.Equal(0, StoredProductCount());
    }

    [Fact]
    public async Task Get_by_id_requires_token()
    {
        var writer = await AuthHelper.CreateAuthenticatedClientAsync(_factory);
        var created = await (await writer.PostAsJsonAsync("/api/products", new CreateProductRequest("Pen", null, 1m, 1)))
            .Content.ReadFromJsonAsync<ProductDto>();

        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync($"/api/products/{created!.Id}")).StatusCode);
        Assert.Equal(created, await writer.GetFromJsonAsync<ProductDto>($"/api/products/{created.Id}"));
    }

    // Products are per-user, so no API call can see every stored product; count them in the database.
    private int StoredProductCount()
    {
        using var scope = _factory.Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<AppDbContext>().Products.Count();
    }

    [Fact]
    public async Task Expired_token_is_rejected()
    {
        var expired = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: "pocnet-tests",
            audience: "pocnet-tests",
            claims: [new("sub", "someone")],
            notBefore: DateTime.UtcNow.AddHours(-2),
            expires: DateTime.UtcNow.AddHours(-1),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ApiFactory.JwtSigningKey)),
                SecurityAlgorithms.HmacSha256)));
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", expired);

        var response = await _client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
