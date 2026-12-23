using Microsoft.AspNetCore.Identity;
using PocNet.Application.Auth;
using PocNet.Application.Common;
using PocNet.Infrastructure.Identity;

namespace PocNet.Infrastructure.Auth;

internal sealed class AuthService(
    UserManager<ApplicationUser> users,
    JwtTokenGenerator tokens,
    TimeProvider clock) : IAuthService
{
    // One message for every login failure, so callers cannot probe which emails exist or are locked.
    private const string InvalidCredentials = "Invalid email or password.";

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var email = request.Email?.Trim() ?? string.Empty;
        if (await users.FindByEmailAsync(email) is not null)
            throw new ConflictException("Email is already registered.");

        var user = new ApplicationUser { UserName = email, Email = email, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
        var result = await users.CreateAsync(user, request.Password ?? string.Empty);

        if (!result.Succeeded)
        {
            if (result.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
                throw new ConflictException("Email is already registered.");
            throw new ValidationException(string.Join(" ", result.Errors.Select(e => e.Description)));
        }

        return tokens.Generate(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var password = request.Password ?? string.Empty;
        var user = await users.FindByEmailAsync(request.Email?.Trim() ?? string.Empty);

        if (user is null)
        {
            // Hash anyway so response time does not reveal whether the email exists.
            users.PasswordHasher.HashPassword(new ApplicationUser(), password);
            throw new UnauthorizedException(InvalidCredentials);
        }

        if (await users.IsLockedOutAsync(user))
        {
            // Same cost as a real check, so timing does not reveal that the account is locked.
            users.PasswordHasher.HashPassword(user, password);
            throw new UnauthorizedException(InvalidCredentials);
        }

        if (!await users.CheckPasswordAsync(user, password))
        {
            await users.AccessFailedAsync(user);
            throw new UnauthorizedException(InvalidCredentials);
        }

        await users.ResetAccessFailedCountAsync(user);
        return tokens.Generate(user);
    }
}
