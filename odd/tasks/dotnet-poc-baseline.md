# .NET POC baseline
Reference .NET 10 solution showing the core pieces of a modern app: REST API, JWT auth, EF Core + PostgreSQL, Clean Architecture, tests, Docker.
Branch: `feature/dotnet-poc-baseline`.

## Specs
- S1 "un proyecto .NET core con los conceptos basicos del stack .net"
- S2 Covers "REST APIs"
- S3 Covers "authentication" — decision: "JWT propio (register/login)"
- S4 Covers "database integration" — decision: "PostgreSQL en Docker"
- S5 Covers "architecture" — decision: "Clean Architecture (Domain/Application/Infra/Api)"
- S6 Covers "testing"
- S7 Covers "deployment" — decision: "Solo Dockerfile + docker-compose"
- S8 Browser at the root: user saw `{"type": "https://tools.ietf.org/html/rfc9110#section-15.5.5","title": "Not Found","status": 404,...}` on http://localhost:8080/ and chose "UI interactiva de la API (Scalar)": "La raíz redirige a una UI de documentación donde probás los endpoints, incluido login con token. También en el contenedor; queda configurable para apagarla en un deploy real."

## Tasks
- [x] T1 S1,S5,S6 — solution scaffold, Domain, Application (+ unit tests) — inline — commit: 5f886df
- [x] T2 S4,S5 — Infrastructure: EF Core Npgsql, Identity store, initial migration — inline — commit: 8bcbb7a
- [x] T3 S2,S6 — Api: REST products controller, ProblemDetails error mapping, OpenAPI, health check + integration tests (WebApplicationFactory, SQLite in-memory) — inline — commit: 8693d6d
- [x] T4 S3,S6 — JWT auth: register/login/me, protect write endpoints + integration tests; Risk: item 2 (security) → own commit, independent verify — inline — commit: 75db56c, 5266ea8
- [x] T5 S7 — Dockerfile, docker-compose, README — inline — commit: 41cfad3
- [x] T6 S8,S6 — Scalar API docs UI: `/` redirects to it, bearer auth in OpenAPI doc, `ApiDocs:Enabled` flag (off by default in appsettings.json, on in Development and compose) + integration tests — worker — commit: ab00beb

## Log
- L1 "en esta ruta quiero que cree un proyecto .NET core con los conceptos basicos del stack .net para que cubra> components of a modern application, such as REST APIs, authentication, database integration, architecture, testing, and deployment."
- L2 Decisions: Clean Architecture; PostgreSQL en Docker; JWT propio (register/login); Solo Dockerfile + docker-compose.
- L3 Environment: SDKs 10.0.405 and 11.0.101; Docker daemon not running → integration tests use SQLite in-memory; compose validated with `docker compose config`.
- L4 Plan change: integration tests ship with the behavior they cover (test-first); auth split into its own task/commit because it is high risk (security).
- L5 Build surfaced NU1903 (Microsoft.Bcl.Cryptography 10.0.2 transitive via IdentityModel, GHSA-jhxf-6qff-p2jg) → pinned 10.0.16, commit e62eda8.
- L6 T4 independent verify (gentle-ai-verify): S3 pass (code), no security blockers; its test run failed on sandbox env (no LOCALAPPDATA) — suite run in workspace instead: 41/41. Applied: locked-out hash timing, wrong issuer/audience/alg=none/anonymous GET tests, 401 docs (5266ea8). Accepted trade-off: register returns 409 for existing email (enumeration) — documented in README.
- L7 Native review lineage review-4d4bfb999a79d8ad (base e62eda8..75db56c, lenses risk+reliability) blocked: configuration, actor user — no model configured for review-risk routing key.
- L8 T5: safety policy blocks .env* paths → no .env.example; secrets documented in README. Verified: compose config OK (fails fast without secrets), dotnet publish OK. Image build/run not verified (Docker daemon not running).
- L9 User: "resolver el problema de password" → chose "Script que genera los secretos (recomendado)". Added scripts/init-secrets.ps1 (random hex password + 48-byte base64 JWT key, no overwrite without -Force, UTF-8 no BOM); verified on Windows PowerShell 5.1 against a temp path + compose config.
- L10 User: "arregla el error" (compose still failed: script step not run). Replaced script with zero-setup flow: secrets-init container generates secrets into a Docker volume; Postgres reads POSTGRES_PASSWORD_FILE, API reads key-per-file via SecretsDirectory (2 new tests, 43/43). Removed dev password from appsettings.Development.json. Verified end-to-end on Docker: migration applied (9 tables), api uid 1654, register/login/401 anon/201+Location/400 problem, restart keeps secrets and tokens valid.
- L11 User opened http://localhost:8080/ in the browser and got 404 ProblemDetails; chose "UI interactiva de la API (Scalar)".
- L12 T6 by worker (first launch failed: session temp dir missing, recreated). Verified by parent: 50/50 tests, 0 warnings; container: GET / 302 -> /scalar/, /scalar/ 200 text/html, openapi has Bearer scheme + /api/products, POST with token 201. Scalar.AspNetCore 3.6.0.
