using Microsoft.AspNetCore.Identity;

namespace PocNet.Infrastructure.Identity;

/// <summary>Identity user. Lives in Infrastructure: the domain has no notion of credentials.</summary>
public sealed class ApplicationUser : IdentityUser
{
    public DateTime CreatedAtUtc { get; set; }
}
