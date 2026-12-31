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
- [x] T2 S5,S6(frontend) — frontend: `bulkDeleteProducts` API call + `useBulkDeleteProducts` hook, row/page checkboxes, toolbar button + confirm dialog, MSW handler, tests, frontend README — worker — commit: b4119fa
- [x] T4 S3,S4,S6 — review follow-up: set-based owner-scoped delete (no load/save concurrency window), pin tests (invalid token, 101 duplicate ids, malformed id), ARCHITECTURE.md — Risk: items 1,2 — inline — commit: (this commit)
- [x] T3 — verify (gentle-ai-verify) per S#, then work-unit commits and RDD assess — parent

## Log

- L1 — "GEnerata la operacion de delete para borrar los productos."
- L2 — Finding: single delete already exists end to end (`DELETE /api/products/{id}`, `useDeleteProduct`, `DeleteProductDialog` on the detail page).
- L3 — User decisions: scope "Borrado múltiple (seleccionar varios)"; endpoint "POST /api/products/bulk-delete { ids: [...] }"; invalid ids "Borra los propios, ignora el resto, devuelve deletedCount"; limit "1 a 100 (igual que pageSize máx.)"; UI "Checkbox por fila + 'seleccionar página'".
- L5 — T1 evidence: RED unit 6/6 failing, integration 12/13 failing (route missing); GREEN unit 56/56, integration 67/67 (parent re-run). Message for empty/missing/null/>100: `Ids must contain between 1 and 100 items.` Limit counts ids as sent (before dedupe). Empty body allowed through to the service. Owned matches loaded tracked, Remove each, one SaveChanges. Npgsql `Contains` translation not run (SQLite only). Known edge: concurrent delete between load and save → EF concurrency exception (500) [Inferred].
- L6 — T1 commit c767e0e. Native review lineage review-1335a4a67c97ec92 (lenses risk, resilience, reliability; 3 runs anthropic/claude-sonnet-5-6): approved, acknowledged, authority burned. Advisory: R3-001/R4-001 concurrent delete between load and SaveChanges → whole batch 500 (contradicts S3 "ignora el resto"); R3-002 no malformed-id test. Verify (gentle-ai-verify): S2,S3,S4,S6(API) met by static inspection, runtime unavailable in its env (parent ran suites: unit 56/56, integration 67/67); non-blocking: same concurrency gap, missing tests for 101 duplicates / malformed id / invalid token, ARCHITECTURE.md lacks bulk delete. → T4.
- L7 — T2 evidence: RED 6/6 failing (no checkbox role); GREEN parent re-run vitest 89/89, lint 0, tsc 0. UX choices: dialog stays open on API error with selection kept; cancel keeps selection; select-all lives in a bar above the cards (list renders cards, no table); toast "Deleted N product(s)." / "No products were deleted.".
- L8 — Slice boundary: running count 930 authored lines after b4119fa (> ~400). Delivery shape decided at publish time (ask-on-risk).
- L4 — Delivery strategy: ask-on-risk. Forecast ~450 authored lines (T1 ~200, T2 ~250); T1 is its own commit (high risk).
- L9 — T4 evidence: repository now `ExecuteDeleteAsync` owner-scoped (no load/save window); unit 56/56, integration 70/70 (+3 pins: invalid token 401, 101 duplicate ids 400, malformed id 400; all nothing deleted). Pins written after the fix — no meaningful RED for the concurrency window (not deterministically reproducible in tests); the fix removes it by construction. Postgres check on isolated compose project `pocnet-bulkcheck` (ports 18080/15432, torn down with `down -v`): bulk-delete [p1,p2,p1,foreign,random] → 200 `{"deletedCount":2}`; owner keeps "three"; other user keeps "foreign"; API log `fail|exception` matches were only the `AccessFailedCount` column in Identity SQL. Pre-existing follow-up (not this feature): framework automatic 400 for malformed JSON returns `application/json`, not `application/problem+json`, on every endpoint.
- L10 — T4 native review lineage review-532137005ae93e60 (risk, resilience, reliability): approved, acknowledged, authority burned. Advisory R3-001: stale XML summary on DeleteOwnedByIdsAsync → fixed in a docs commit. T2 slice (c767e0e..b4119fa) assessed medium, not due (under_budget). T4 independent verify (gentle-ai-verify): no verdict returned (ended waiting on its own background job) — reported unavailable; runtime evidence is the parent's (L9).
