# React frontend for PocNet API
React SPA in `frontend/` that consumes the PocNet REST API (auth + products CRUD), following current market best practices.
Branch: `feature/react-frontend` (stacked on `feature/dotnet-poc-baseline`).

## Specs
- S1 "Genrar un UI para usar el backend create, este frontend generalo con reactjs con las mejores practicas del mercado"
- S2 Stack (proposed and accepted): Vite + React + TypeScript strict; TanStack Query (server state); React Router (protected routes); react-hook-form + zod (validation mirroring backend rules); Vitest + Testing Library + MSW; ESLint + Prettier.
- S3 Styling — decision: "Tailwind CSS + shadcn/ui"
- S4 Scope — decision: "Auth + CRUD de productos": "Registro, login, logout, listado paginado, crear/editar/borrar, perfil (/me)"
- S5 Token — decision: "Memoria + sessionStorage": "Sobrevive al refresh, se borra al cerrar la pestaña; sin cambios en el backend."
- S6 Serving — decision: "Vite dev + contenedor nginx en compose": "npm run dev para desarrollar (proxy a la API) y un servicio 'web' en docker compose; sin CORS"
- S7 "mejorar UI para que este mas esleizado y sea responsivo" — flow: design system sync → 3 visual directions in design/ → user picks → implement in frontend/.
- S8 T5 decisions: direction "02 Top nav + tarjetas"; contrast: "Sí, corregirlos (recomendado)"; low stock: "Sí, con umbral ≤ 10"; search/sort: "Sí, en una tarea aparte después".

## Backend contract (from the existing API, for reference)
- `POST /api/auth/register` and `POST /api/auth/login`, body `{ email, password }` → 200 `{ accessToken, tokenType: "Bearer", expiresAtUtc }`. Register: 409 detail "Email is already registered."; 400 with Identity password messages (min 8 chars, requires digit, lowercase, uppercase, non-alphanumeric). Login failure: 401 detail "Invalid email or password." (also when locked out).
- `GET /api/auth/me` (bearer) → `{ userId, email }`.
- `GET /api/products?page=1&pageSize=20` (anonymous, pageSize 1–100) → `{ items: ProductDto[], page, pageSize, totalCount }`.
- `GET /api/products/{id}` (anonymous) → `ProductDto` `{ id, name, description|null, price, stock, createdAtUtc, updatedAtUtc|null }`; 404 problem.
- `POST /api/products` (bearer) body `{ name, description?, price, stock }` → 201 + Location; `PUT /api/products/{id}` (bearer) → 200 ProductDto; `DELETE /api/products/{id}` (bearer) → 204.
- Rules: name required, trimmed, ≤200; description ≤2000; price ≥0 (2 decimals); stock integer ≥0.
- Errors are RFC 9457 `application/problem+json` with `title`, `status`, `detail`. 401 without body when the token is missing/invalid/expired.
- API listens on http://localhost:8080 via `docker compose up -d`.

## Tasks
- [x] T1 S1,S2,S3,S5 — scaffold `frontend/` (Vite React TS, Tailwind, shadcn/ui, ESLint/Prettier, Vitest+MSW), typed API client with problem-details errors, auth (register/login/logout/me, token in memory+sessionStorage, expiry + 401 handling), app shell + protected routes + tests — worker — commit: 1cad004
- [x] T2 S4 — products screens: paged list, detail, create/edit form (zod mirroring backend rules), delete with confirmation, empty/loading/error states, toasts + tests — worker — commit: cf2a226
- [x] T3 S6 — Vite dev proxy, `frontend/Dockerfile` (multi-stage, nginx, SPA fallback, `/api` proxy to api), compose `web` service, README — worker — commit: 385d740
- [x] T4 S7 — design system sync + 3 visual directions (design/pocnet-ui-refresh/) — worker — commit: 3534280
- [x] T5 S7,S8 — implement design/pocnet-ui-refresh/02-top-nav-cards.html in frontend/ (responsive, all screens, contrast fixes, low stock ≤10) + tests — worker — commit: b2e64ee
- [ ] T6 S8 — search + sort: backend `GET /api/products?search=&sort=` + frontend controls + tests — pending, after T5 — commit: _

## Log
- L1 "Genrar un UI para usar el backend create, este frontend generalo con reactjs con las mejores practicas del mercado"
- L2 Decisions: Tailwind CSS + shadcn/ui; Auth + CRUD de productos; Memoria + sessionStorage; Vite dev + contenedor nginx en compose.
- L3 Environment: Node v26.15.1, npm 11.21.3 (no pnpm); Docker running.
- L4 T1 verified by parent: lint/typecheck 0, 37/37 tests, build OK (chunk 658 kB > 500 kB advisory), npm audit 0. Removed template leftovers. `cn` package: maintainer shadcn, repo shadcn-ui/cn [Inferred legit]. TS pinned ~6.0 (typescript-eslint limit).
- L5 T2/T3 verified by parent: prettier/lint/typecheck OK, 59/59 tests, build without chunk warning (entry 426 kB). Containers: web on :3000 serves SPA + deep links (200), missing asset 404, security + cache headers, gzip, /api proxy (register + POST 201), nginx uid 101. nginx pinned 1.30-alpine. Prices shown as USD [Inferred].
- L6 User asked whether products are per user: they are a shared global catalog; any authenticated user can edit/delete any product. Offered ownership variants (public read + owner-only write, or private per user); no decision yet.
- L7 "mejorar UI para que este mas esleizado y sea responsivo"
- L8 T4 design: synced `design/system.md` + `design/system.html` from `frontend/src/index.css`, `components.json`, `components/ui/**`. Directions in `design/pocnet-ui-refresh/`: `01-sidebar-workspace.html`, `02-top-nav-cards.html`, `03-dense-split-view.html` (manifest `design.json`). Awaiting user pick; none chosen yet.
- L9 User: "implementa el diseño". Chosen artboard: 02-top-nav-cards.html (handed off via gentle_design implement); 01 and 03 are alternatives. Contrast fixes yes; low stock ≤10 yes; search/sort as a separate later task.
- L10 T5 verified by parent: lint/typecheck/prettier OK, 71/71 tests, build OK (entry 428 kB); web container rebuilt, serves indigo tokens (--primary oklch(48.8% .243 264.376), radius .75rem). Not checked in a real browser.
