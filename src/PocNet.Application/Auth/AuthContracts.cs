namespace PocNet.Application.Auth;

public sealed record RegisterRequest(string Email, string Password);

public sealed record LoginRequest(string Email, string Password);

public sealed record AuthResponse(string AccessToken, string TokenType, DateTime ExpiresAtUtc);

public sealed record CurrentUserResponse(string UserId, string Email);

/// <summary>Authentication use cases. Implemented in Infrastructure on top of ASP.NET Core Identity.</summary>
public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
}
