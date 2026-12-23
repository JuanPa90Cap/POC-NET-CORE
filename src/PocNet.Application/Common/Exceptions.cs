namespace PocNet.Application.Common;

/// <summary>The requested resource does not exist. Mapped to HTTP 404 by the API.</summary>
public sealed class NotFoundException(string message) : Exception(message);

/// <summary>The request is malformed at the use-case level. Mapped to HTTP 400 by the API.</summary>
public sealed class ValidationException(string message) : Exception(message);

/// <summary>Credentials are missing or invalid. Mapped to HTTP 401 by the API.</summary>
public sealed class UnauthorizedException(string message) : Exception(message);

/// <summary>The request conflicts with existing state. Mapped to HTTP 409 by the API.</summary>
public sealed class ConflictException(string message) : Exception(message);
