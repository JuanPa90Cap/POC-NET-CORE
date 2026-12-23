using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Options;
using PocNet.IntegrationTests.Infrastructure;

namespace PocNet.IntegrationTests;

public class StartupValidationTests
{
    [Fact]
    public void App_refuses_to_start_with_a_signing_key_shorter_than_32_bytes()
    {
        using var factory = new ApiFactory().WithWebHostBuilder(b => b.UseSetting("Jwt:SigningKey", "too-short"));

        var ex = Assert.Throws<OptionsValidationException>(() => factory.CreateClient());
        Assert.Contains("SigningKey must be at least 32 bytes", ex.Message);
    }

    [Fact]
    public void Secrets_directory_files_override_configuration()
    {
        // Docker mounts one file per setting (name uses "__" as section separator).
        var dir = Directory.CreateTempSubdirectory("pocnet-secrets-");
        try
        {
            File.WriteAllText(Path.Combine(dir.FullName, "Jwt__SigningKey"), "too-short");
            using var factory = new ApiFactory().WithWebHostBuilder(b => b.UseSetting("SecretsDirectory", dir.FullName));

            var ex = Assert.Throws<OptionsValidationException>(() => factory.CreateClient());
            Assert.Contains("SigningKey must be at least 32 bytes", ex.Message);
        }
        finally
        {
            dir.Delete(recursive: true);
        }
    }

    [Fact]
    public void Missing_secrets_directory_fails_startup()
    {
        var missing = Path.Combine(Path.GetTempPath(), $"pocnet-missing-{Guid.NewGuid():N}");
        using var factory = new ApiFactory().WithWebHostBuilder(b => b.UseSetting("SecretsDirectory", missing));

        var ex = Assert.ThrowsAny<Exception>(() => factory.CreateClient());
        Assert.Contains(missing, ex.ToString());
    }
}
