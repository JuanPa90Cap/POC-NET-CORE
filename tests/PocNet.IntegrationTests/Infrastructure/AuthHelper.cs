using System.Net.Http.Headers;
using System.Net.Http.Json;
using PocNet.Application.Auth;

namespace PocNet.IntegrationTests.Infrastructure;

public static class AuthHelper
{
    public const string Password = "Str0ng!Passw0rd";

    public static async Task<AuthResponse> RegisterAsync(HttpClient client, string email, string password = Password)
    {
        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequest(email, password));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
    }

    public static async Task<HttpClient> CreateAuthenticatedClientAsync(ApiFactory factory, string? email = null)
    {
        var client = factory.CreateClient();
        var auth = await RegisterAsync(client, email ?? $"user-{Guid.NewGuid():N}@example.com");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return client;
    }
}
