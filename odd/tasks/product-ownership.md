# Product ownership — per-user isolation

Each user sees and manages only the products they created. Branch: `feature/react-frontend` (continues the open feature branch).
High risk: item 1 (migration deletes existing products), item 2 (authorization), item 3 (read endpoints stop being anonymous).

## Specs

- S1 — User request: "valida para que los usuarios puedar ver una unicamente sus productos".
- S2 — Products have an owner: `Product` stores the creating user's id (JWT `sub`); `POST /api/products` sets it from the authenticated user, never from the request body.
- S3 — Existing products without owner: "Borrarlos" — the migration deletes all existing products before adding the required owner column.
- S4 — Reads require login: "Sí, todo requiere login (Recomendado)" — `GET /api/products` and `GET /api/products/{id}` return 401 without a valid token.
- S5 — List, count (paging `total`), search and sort only consider the current user's products.
- S6 — Another user's product: "404 Not Found (Recomendado)" — GET/PUT/DELETE of a product owned by someone else return 404 with the same problem details as a nonexistent id, and leave the product unchanged.
- S7 — Frontend: product list and detail routes require login (anonymous users go to login); nav, MSW handlers, tests, README updated to match.

## Tasks

- [x] T1 S2,S3,S4,S5,S6 — backend: Product.OwnerId, current-user abstraction, owner-filtered repository/service, controller auth, migration deleting existing products, unit + integration tests, README — Risk: items 1,2,3 — worker — commit: a7e1ae3
- [x] T2 S7 — frontend: protect product list/detail routes, update nav/landing, MSW handlers and tests, README — worker — commit: c08864e (no-sub pin test: 0dda602)

## Log

- L1 — "valida para que los usuarios puedar ver una unicamente sus productos"
- L2 — Validation finding: products had no owner, GET endpoints were `[AllowAnonymous]`, any authenticated user could edit/delete any product.
- L4 — T1 evidence: RED 8 integration failures + unit compile errors; GREEN unit 50/50, integration 52/52 (re-run by parent). Migration script: `DELETE FROM products;` precedes `ALTER TABLE products ADD "OwnerId"`. Deviation: ownerId is a repository parameter, not a ProductListQuery field; OwnerId unbounded text to match AspNetUsers.Id.
- L5 — Verify (gentle-ai-verify): S2,S5,S6 met by static inspection; runtime commands unavailable in its probe env. Parent ran migration on disposable postgres:17-alpine: seeded 1 legacy product under InitialCreate → 0 after AddProductOwner; OwnerId text NOT NULL; IX_products_OwnerId; FK_products_AspNetUsers_OwnerId ON DELETE CASCADE; Down removes column. S3 verified. Added test Valid_token_without_sub_is_rejected_and_stores_nothing (verify non-blocking finding 1).
- L6 — T2 evidence: RED 6 failing route/nav tests; GREEN parent re-run lint 0, tsc 0, vitest 83/83; AuthApiTests 16/16. Worker UX call: nav hidden for signed-out users; logout uses flushSync(signOut) before navigate('/login').
- L7 — Native review lineage review-11079d573584389f on a7e1ae3 (lenses risk, resilience, reliability; anthropic/claude-sonnet-5-6): approved, acknowledged, authority burned. Advisory (non-blocking) follow-ups: R3-001/R4-002 POST with valid token for a deleted user hits owner FK → likely 500 instead of 401; R3-002 no-sub test — already covered by 0dda602; R3-003 no automated migration/cascade test (manual Postgres check in L5); R4-001 migration not compatible with previous build — stop writers during deploy, run Down before redeploying old build.
- L3 — User decisions: existing products → "Borrarlos"; reads → "Sí, todo requiere login (Recomendado)"; foreign product → "404 Not Found (Recomendado)".
