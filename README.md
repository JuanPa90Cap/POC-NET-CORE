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
frontend/                React SPA (Vite, React, TypeScript) for the API. See frontend/README.md.
tests/
  PocNet.UnitTests         Domain + use cases, no I/O.
  PocNet.IntegrationTests  The real HTTP pipeline via WebApplicationFactory, on SQLite in-memory.
```

Dependencies point inward: `Api → Infrastructure → Application → Domain`.
Application defines interfaces and Infrastructure implements them, so the domain and use cases never reference EF Core or ASP.NET.

| Concern | Where | Notes |
|---|---|---|
| REST | `Api/Controllers` | Resource routes, `201 Created` + `Location`, paging (`page`, `pageSize` ≤ 100), search (`search`) and sort (`sort`). |
| Errors | `Api/Errors/ApiExceptionHandler.cs` | Maps exceptions to RFC 9457 `application/problem+json` responses: 400, 401, 404, 409. Unknown errors become a generic 500. |
| Validation | `Domain/Products/Product.cs` | Invariants live in the entity, so an invalid product can't be created. |
| Database | `Infrastructure/Persistence` | Fluent mappings, a repository, and migrations in `Persistence/Migrations`. |
| Auth | `Infrastructure/Auth`, `Api/Auth` | Identity stores users and password hashes. HS256 JWT bearer tokens, lockout after 5 failed logins. |
| Config | `appsettings*.json` + env vars | The JWT settings are validated at startup, and the app refuses to start with a signing key under 32 bytes. |
| Health | `GET /health` | Includes a database connectivity check. |
| API docs | `GET /` → `/scalar/`, `GET /openapi/v1.json` | Interactive [Scalar](https://scalar.com) UI over the OpenAPI document, with a JWT bearer scheme. Controlled by `ApiDocs:Enabled`: off in `appsettings.json`, on in Development and in docker compose. When off, all three routes return 404. |

## API

| Method | Route | Auth |
|---|---|---|
| POST | `/api/auth/register` | anonymous → `{ accessToken, tokenType, expiresAtUtc }` |
| POST | `/api/auth/login` | anonymous |
| GET | `/api/auth/me` | bearer |
| GET | `/api/products?page=1&pageSize=20&search=mouse&sort=-price` | bearer |
| GET | `/api/products/{id}` | bearer |
| POST | `/api/products` | bearer |
| PUT | `/api/products/{id}` | bearer |
| DELETE | `/api/products/{id}` | bearer |
| POST | `/api/products/bulk-delete` `{ ids: [...] }` | bearer → `{ deletedCount }` |

**Product ownership.** Every product belongs to the user who created it: `POST /api/products` takes the owner
from the token's `sub` claim and ignores any owner sent in the body. Users only see and manage their own products.
The list, its `totalCount`, `search` and `sort` cover only the caller's products. `GET`/`PUT`/`DELETE` on another
user's product returns the same `404` problem details as a nonexistent id, and the product is not changed.
Deleting a user deletes their products (cascade).

List query parameters (all optional; omitting `search` and `sort` returns oldest first):

- `search`: trimmed, case-insensitive substring match on name or description; blank = no filter; more than 100 characters → 400 `Search cannot exceed 100 characters.` `totalCount` is the filtered count.
- `sort`: `name`, `-name`, `price`, `-price`, `stock`, `-stock`, `createdAt` (default), `-createdAt` (`-` = descending); ties broken by id; anything else → 400 `Sort must be one of: name, -name, price, -price, stock, -stock, createdAt, -createdAt.`

**Bulk delete.** `POST /api/products/bulk-delete` with `{ "ids": ["<guid>", ...] }` deletes the caller's products
among `ids` and returns `200 { "deletedCount": n }`. Ids that do not exist or belong to another user are ignored
(those products are not changed), and duplicate ids count once. A missing body, missing/empty `ids` or more than
100 ids → 400 `Ids must contain between 1 and 100 items.` and nothing is deleted. Without a token → 401.

`src/PocNet.Api/PocNet.Api.http` has ready-to-run requests for VS Code / Visual Studio / Rider.

## Run everything in containers

Requirements: Docker. No manual setup and no secrets file:

```powershell
docker compose up -d --build
curl.exe http://localhost:8080/health      # Healthy
```

Open http://localhost:8080/ in a browser: it redirects to the Scalar UI (`/scalar/`), where you can try every endpoint.
To call protected endpoints, run `POST /api/auth/register` (or `/api/auth/login`), copy the `accessToken`
from the response, paste it into the **Bearer** authentication field, and send the request.

The docs are on because compose sets `ApiDocs__Enabled: "true"`. For a real deploy, set `ApiDocs__Enabled=false`
(or remove the variable; the default in `appsettings.json` is off): `/`, `/scalar/` and `/openapi/v1.json` then return 404.

On first run, the `secrets-init` container generates a random database password and JWT signing key
into the `secrets` Docker volume. Postgres reads the password through `POSTGRES_PASSWORD_FILE`.
The API reads one file per setting (`ConnectionStrings__Default`, `Jwt__SigningKey`) from `SecretsDirectory`,
using the .NET key-per-file configuration provider. The secrets never touch the repository or the host filesystem.

The `api` container runs as `Production`, as a non-root user, on port 8080, and applies pending migrations on startup.

**After pulling or changing code**, rebuild the images: running containers keep the code they were built with.
A new endpoint called from a newer frontend (for example `npm run dev`) otherwise fails against the old API
(a missing route answers `405`). The database volume and its data are kept:

```powershell
docker compose up -d --build api web
```

To reset everything (database and secrets): `docker compose down -v`.

### Demo data (development only)

With the API running, seed 200 demo products owned by a demo user, created through the API so every
validation applies:

```powershell
./scripts/seed-demo-data.ps1                       # http://localhost:8080, 200 products
./scripts/seed-demo-data.ps1 -Count 50 -BaseUrl http://localhost:3000
```

Log in to the web app as `demo@pocnet.local` / `Demo-Passw0rd` to see them. The script registers the user
on first run and does nothing if that user already has products; delete them (bulk delete) to reload.
That password is a published development credential: never use it outside local development.

## Run the API from your IDE

Requirements: .NET SDK 10 (pinned in `global.json`). Start only the database, then pass the generated
connection string to the API:

```powershell
docker compose up -d db
$pw = docker compose exec -T db cat /run/secrets/postgres_password
$env:ConnectionStrings__Default = "Host=localhost;Port=5432;Database=pocnet;Username=pocnet;Password=$pw"
dotnet run --project src/PocNet.Api    # Development: applies migrations, enables the Scalar UI at /
```

## Frontend

`frontend/` is a React SPA (Vite + React + TypeScript, TanStack Query, React Router, Tailwind CSS + shadcn/ui)
for registering, signing in and managing products. Details in [`frontend/README.md`](frontend/README.md).

```
browser ──► web (nginx, :3000) ──► /            static SPA (index.html fallback for client routes)
                               └─► /api/*       proxied to api:8080
```

**In containers:** `docker compose up -d --build` also starts the `web` service.

- http://localhost:3000 – the UI
- http://localhost:8080 – the API and its Scalar docs

**Local development** (hot reload):

```bash
docker compose up -d api          # API on http://localhost:8080 (starts db and secrets-init too)
cd frontend
npm ci
npm run dev                       # http://localhost:5173, /api proxied to http://localhost:8080
```

To point the dev server (or `npm run preview`) at another API, set `API_PROXY_TARGET`,
for example `API_PROXY_TARGET=http://localhost:5000 npm run dev`.

**Why no CORS is needed:** the browser always calls `/api` on the origin that served the page.
The Vite dev server (in development) and nginx (in compose) forward those calls to the API,
so every request is same-origin and the API does not need a CORS policy.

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

> **`AddProductOwner` deletes all existing products.** Products created before ownership existed have no owner,
> so the migration runs `DELETE FROM products;` before adding the required `OwnerId` column (FK to `AspNetUsers`).
> Rolling it back drops the column but does not restore the deleted products. Back up the table first if you need it.

## Known trade-offs (POC scope)

- **Account enumeration on register.** Registering an existing email returns `409`, which reveals that the account exists. Login does not leak this: every failure gets the same message, with comparable timing. For production, add rate limiting or switch to an email-confirmation flow.
- **No token revocation or refresh tokens.** A token stays valid until it expires (`Jwt:ExpiryMinutes`, default 60).
- **Lockout can be triggered by others.** Anyone who knows an email can lock that account for 5 minutes with 5 bad attempts. This is Identity's default behavior.
- **Migrations run on startup.** Convenient for a single instance. With several replicas, run them as a separate deployment step instead.
- **HTTP only inside the container.** TLS is expected to terminate at a reverse proxy or ingress.
