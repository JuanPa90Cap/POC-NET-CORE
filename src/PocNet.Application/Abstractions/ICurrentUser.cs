namespace PocNet.Application.Abstractions;

/// <summary>
/// The authenticated caller. Application defines it; the API implements it from the request's token.
/// </summary>
public interface ICurrentUser
{
    /// <summary>Id of the authenticated user (JWT <c>sub</c>).</summary>
    /// <exception cref="Common.UnauthorizedException">No authenticated user is present.</exception>
    string UserId { get; }
}
