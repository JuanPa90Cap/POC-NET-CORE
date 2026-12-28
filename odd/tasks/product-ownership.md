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

- [ ] T1 S2,S3,S4,S5,S6 — backend: Product.OwnerId, current-user abstraction, owner-filtered repository/service, controller auth, migration deleting existing products, unit + integration tests, README — Risk: items 1,2,3 — commit: —
- [ ] T2 S7 — frontend: protect product list/detail routes, update nav/landing, MSW handlers and tests, README — commit: —

## Log

- L1 — "valida para que los usuarios puedar ver una unicamente sus productos"
- L2 — Validation finding: products had no owner, GET endpoints were `[AllowAnonymous]`, any authenticated user could edit/delete any product.
- L3 — User decisions: existing products → "Borrarlos"; reads → "Sí, todo requiere login (Recomendado)"; foreign product → "404 Not Found (Recomendado)".
