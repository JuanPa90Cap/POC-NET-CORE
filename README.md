# PocNet — .NET 10 reference API

A small product-catalog API that shows the core pieces of a modern .NET application:
REST endpoints, JWT authentication, EF Core with PostgreSQL, Clean Architecture,
automated tests, and container-based deployment.

## Architecture

```
src/
  PocNet.Domain          Entities and invariants (Product). No dependencies.
  PocNet.Application     Use cases (ProductService), ports (IProductRepository, IAuthService), DTOs, exceptions.
  PocNet.Infrastructure  EF Core + Npgsql, ASP.NET Core Identity, JWT issuing, migrations.
  PocNet.Api             Composition root: controllers, auth setup, error handling, OpenAPI, health checks.
tests/
  PocNet.UnitTests         Domain + use cases, no I/O.
  PocNet.IntegrationTests  The real HTTP pipeline via WebApplicationFactory, on SQLite in-memory.
```

Dependencies point inward: `Api → Infrastructure → Application → Domain`.
Application defines interfaces and Infrastructure implements them, so the domain and use cases never reference EF Core or ASP.NET.

| Concern | Where | Notes |
|---|---|---|
| REST | `Api/Controllers` | Resource routes, `201 Created` + `Location`, paging (`page`, `pageSize` ≤ 100). |
| Errors | `Api/Errors/ApiExceptionHandler.cs` | Maps exceptions to RFC 9457 `application/problem+json` responses: 400, 401, 404, 409. Unknown errors become a generic 500. |
| Validation | `Domain/Products/Product.cs` | Invariants live in the entity, so an invalid product can't be created. |
| Database | `Infrastructure/Persistence` | Fluent mappings, a repository, and migrations in `Persistence/Migrations`. |
| Auth | `Infrastructure/Auth`, `Api/Auth` | Identity stores users and password hashes. HS256 JWT bearer tokens, lockout after 5 failed logins. |
| Config | `appsettings*.json` + env vars | The JWT settings are validated at startup, and the app refuses to start with a signing key under 32 bytes. |
| Health | `GET /health` | Includes a database connectivity check. |
| OpenAPI | `GET /openapi/v1.json` | Development environment only. |

## API

| Method | Route | Auth |
|---|---|---|
| POST | `/api/auth/register` | anonymous → `{ accessToken, tokenType, expiresAtUtc }` |
| POST | `/api/auth/login` | anonymous |
| GET | `/api/auth/me` | bearer |
| GET | `/api/products?page=1&pageSize=20` | anonymous |
| GET | `/api/products/{id}` | anonymous |
| POST | `/api/products` | bearer |
| PUT | `/api/products/{id}` | bearer |
| DELETE | `/api/products/{id}` | bearer |

`src/PocNet.Api/PocNet.Api.http` has ready-to-run requests for VS Code / Visual Studio / Rider.

## Run locally

Requirements: .NET SDK 10 (pinned in `global.json`) and Docker.

```powershell
# 1. Database only (secrets: see next section; the dev connection string expects pocnet_dev_password)
$env:POSTGRES_PASSWORD = "pocnet_dev_password"; docker compose up -d db

# 2. API (Development: uses appsettings.Development.json, applies migrations, exposes OpenAPI)
dotnet run --project src/PocNet.Api
```

## Run everything in containers

Compose needs two secrets. It fails fast if either is missing.

| Variable | Purpose |
|---|---|
| `POSTGRES_PASSWORD` | Database password, shared by `db` and `api`. |
| `JWT_SIGNING_KEY` | HMAC key, at least 32 bytes. |

Generate both once with random values. This writes a git-ignored `.env` next to `docker-compose.yml`, which compose loads automatically:

```powershell
./scripts/init-secrets.ps1          # Windows PowerShell 5.1 or PowerShell 7+
docker compose up -d --build
curl.exe http://localhost:8080/health
```

The script never overwrites an existing file. Postgres keeps the password it was first initialized with, so to rotate it,
run `./scripts/init-secrets.ps1 -Force` and then `docker compose down -v` (this deletes the database volume).

If PowerShell blocks the script, run it once with `powershell -ExecutionPolicy Bypass -File scripts/init-secrets.ps1`.

The `api` container runs as `Production`, as a non-root user, on port 8080, and applies pending migrations on startup.

## Tests

```bash
dotnet test PocNet.slnx
```

The integration tests replace PostgreSQL with SQLite in-memory, so they need no Docker.
The trade-off is that provider-specific behavior, and the migrations themselves, are not exercised.
In a real pipeline, add a Testcontainers-based suite against PostgreSQL.

## Migrations

```bash
dotnet tool restore
dotnet ef migrations add <Name> -p src/PocNet.Infrastructure -s src/PocNet.Infrastructure -o Persistence/Migrations
dotnet ef migrations script -p src/PocNet.Infrastructure -s src/PocNet.Infrastructure --idempotent
```

## Known trade-offs (POC scope)

- **Account enumeration on register.** Registering an existing email returns `409`, which reveals that the account exists. Login does not leak this: every failure gets the same message, with comparable timing. For production, add rate limiting or switch to an email-confirmation flow.
- **No token revocation or refresh tokens.** A token stays valid until it expires (`Jwt:ExpiryMinutes`, default 60).
- **Lockout can be triggered by others.** Anyone who knows an email can lock that account for 5 minutes with 5 bad attempts. This is Identity's default behavior.
- **Migrations run on startup.** Convenient for a single instance. With several replicas, run them as a separate deployment step instead.
- **HTTP only inside the container.** TLS is expected to terminate at a reverse proxy or ingress.
