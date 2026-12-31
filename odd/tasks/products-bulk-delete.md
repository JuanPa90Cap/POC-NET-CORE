# Products bulk delete

Let a signed-in user select several of their own products in the list and delete them in one request.
Branch: `feature/products-bulk-delete`. High risk: item 1 (irreversible deletion of stored data), item 2 (ownership authorization).

## Specs

- S1 — User request: "GEnerata la operacion de delete para borrar los productos." Scope chosen: "Borrado múltiple (seleccionar varios)".
- S2 — Endpoint: "POST /api/products/bulk-delete { ids: [...] }". Requires a valid bearer token (401 problem details without one, nothing deleted).
- S3 — Invalid ids: "Borra los propios, ignora el resto, devuelve deletedCount". The caller's products among `ids` are deleted; ids that do not exist or belong to another user are ignored and those products stay unchanged. Response `200 OK` with body `{ "deletedCount": <n> }`. Duplicate ids count once.
- S4 — Limit: "1 a 100 (igual que pageSize máx.)". An empty, missing or more-than-100-id list → `400` problem details, nothing deleted.
- S5 — UI: "Checkbox por fila + 'seleccionar página'". Each row in `/products` has a checkbox; a header checkbox selects/deselects every product on the current page. Selection covers only the current page and clears when page, search or sort change. A "Delete selected (n)" button appears when n ≥ 1 and opens a confirmation dialog; on confirm it calls the endpoint, shows a toast with the deleted count, clears the selection and refreshes the list.
- S6 — Docs: README API table and `docs/ARCHITECTURE.md` (if present) describe the endpoint; Scalar/OpenAPI shows it with the bearer scheme.

## Tasks

- [x] T1 S2,S3,S4,S6(API) — backend: request/response contracts, `ProductService.DeleteManyAsync`, owner-scoped repository delete, controller action, unit + integration tests, README — Risk: items 1,2 — worker — commit: _
- [ ] T2 S5,S6(frontend) — frontend: `bulkDeleteProducts` API call + `useBulkDeleteProducts` hook, row/page checkboxes, toolbar button + confirm dialog, MSW handler, tests, frontend README — worker — commit: _
- [ ] T3 — verify (gentle-ai-verify) per S#, then work-unit commits and RDD assess — parent

## Log

- L1 — "GEnerata la operacion de delete para borrar los productos."
- L2 — Finding: single delete already exists end to end (`DELETE /api/products/{id}`, `useDeleteProduct`, `DeleteProductDialog` on the detail page).
- L3 — User decisions: scope "Borrado múltiple (seleccionar varios)"; endpoint "POST /api/products/bulk-delete { ids: [...] }"; invalid ids "Borra los propios, ignora el resto, devuelve deletedCount"; limit "1 a 100 (igual que pageSize máx.)"; UI "Checkbox por fila + 'seleccionar página'".
- L5 — T1 evidence: RED unit 6/6 failing, integration 12/13 failing (route missing); GREEN unit 56/56, integration 67/67 (parent re-run). Message for empty/missing/null/>100: `Ids must contain between 1 and 100 items.` Limit counts ids as sent (before dedupe). Empty body allowed through to the service. Owned matches loaded tracked, Remove each, one SaveChanges. Npgsql `Contains` translation not run (SQLite only). Known edge: concurrent delete between load and save → EF concurrency exception (500) [Inferred].
- L4 — Delivery strategy: ask-on-risk. Forecast ~450 authored lines (T1 ~200, T2 ~250); T1 is its own commit (high risk).
