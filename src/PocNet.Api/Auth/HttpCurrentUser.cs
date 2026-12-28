using PocNet.Application.Abstractions;
using PocNet.Application.Common;

namespace PocNet.Api.Auth;

/// <summary>
/// Reads the caller from the request's validated JWT. Claims keep their JWT names
/// (MapInboundClaims = false), so the user id is the raw <c>sub</c> claim.
/// </summary>
internal sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public string UserId
    {
        get
        {
            var user = accessor.HttpContext?.User;
            var id = user?.Identity?.IsAuthenticated == true ? user.FindFirst("sub")?.Value : null;
            return string.IsNullOrWhiteSpace(id)
                ? throw new UnauthorizedException("An authenticated user is required.")
                : id;
        }
    }
}
