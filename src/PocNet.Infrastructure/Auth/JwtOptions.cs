using System.Text;

namespace PocNet.Infrastructure.Auth;

/// <summary>Bound from the "Jwt" configuration section. The signing key must come from a secret store or env var.</summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";
    public const int MinSigningKeyBytes = 32; // HMAC-SHA256 requires >= 256-bit keys.

    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string SigningKey { get; set; } = string.Empty;
    public int ExpiryMinutes { get; set; } = 60;

    public bool IsValid() =>
        !string.IsNullOrWhiteSpace(Issuer)
        && !string.IsNullOrWhiteSpace(Audience)
        && Encoding.UTF8.GetByteCount(SigningKey ?? string.Empty) >= MinSigningKeyBytes
        && ExpiryMinutes is > 0 and <= 1440;
}
