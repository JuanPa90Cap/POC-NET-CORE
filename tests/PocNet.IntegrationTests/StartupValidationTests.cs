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
}
