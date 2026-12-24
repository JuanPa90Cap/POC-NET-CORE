using Microsoft.EntityFrameworkCore;
using PocNet.Api.Auth;
using PocNet.Api.Errors;
using PocNet.Api.OpenApi;
using PocNet.Application;
using PocNet.Infrastructure;
using PocNet.Infrastructure.Persistence;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Container secrets: one file per setting (e.g. Jwt__SigningKey), mounted by docker compose.
// Added last, so it overrides appsettings and env vars. A configured but missing directory fails startup.
var secretsDirectory = builder.Configuration["SecretsDirectory"];
if (!string.IsNullOrWhiteSpace(secretsDirectory))
{
    if (!Directory.Exists(secretsDirectory))
        throw new DirectoryNotFoundException($"SecretsDirectory '{secretsDirectory}' does not exist.");
    builder.Configuration.AddKeyPerFile(secretsDirectory, optional: false);
}

// Composition root: the only place that knows every layer.
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddJwtAuthentication();
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecurityTransformer>();
    options.AddOperationTransformer<BearerSecurityTransformer>();
});
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();

var app = builder.Build();

if (app.Configuration.GetValue<bool>("Database:ApplyMigrationsOnStartup"))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

app.UseExceptionHandler();
app.UseStatusCodePages();

// Interactive API docs. Off by default (appsettings.json); on in Development and docker compose.
if (app.Configuration.GetValue<bool>("ApiDocs:Enabled"))
{
    app.MapOpenApi(); // GET /openapi/v1.json
    app.MapScalarApiReference(options => options.AddPreferredSecuritySchemes([BearerSecurityTransformer.SchemeName])); // GET /scalar/
    app.MapGet("/", () => Results.Redirect("/scalar/")).ExcludeFromDescription();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();

// Exposes the entry point to WebApplicationFactory in the integration tests.
public partial class Program;
