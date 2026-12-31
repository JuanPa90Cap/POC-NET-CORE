# PocNet web

React SPA for the PocNet API (auth + products).

Every product page (`/products`, `/products/:id`, create and edit) requires login: anonymous
visitors are sent to `/login?redirect=…` and return there after logging in. The API only returns
the signed-in user's own products, so the list, search, sort and paging cover just those. Login and
register are the only public pages; the app navigation is shown to signed-in users only.

Bulk delete: each product card in `/products` has a checkbox and "Select all" selects every product
on the current page. The selection covers that page only and clears when the page, page size,
search or sort changes. "Delete selected (n)" asks for confirmation, then calls
`POST /api/products/bulk-delete` with `{ "ids": [...] }` (1–100 ids; the API deletes only the
caller's products and ignores the rest), toasts the returned `deletedCount`, clears the selection
and refreshes the list. On an error the toast shows the API's problem detail and the selection is
kept.

Stack: Vite, React, TypeScript (strict), React Router, TanStack Query, react-hook-form + zod,
Tailwind CSS + shadcn/ui, Vitest + Testing Library + MSW, ESLint + Prettier.

## Scripts

| Command             | Purpose                             |
| ------------------- | ----------------------------------- |
| `npm run dev`       | Vite dev server, `/api` proxied     |
| `npm run build`     | Type-check and build to `dist/`     |
| `npm run preview`   | Serve the production build locally  |
| `npm run lint`      | ESLint                              |
| `npm run typecheck` | TypeScript project build (no emit)  |
| `npm test`          | Vitest (watch); `npm test -- --run` |
| `npm run format`    | Prettier                            |

## Structure

- `src/app` – providers, query client, routes
- `src/lib/api` – typed `fetch` client, RFC 9457 `ApiError`
- `src/lib/session` – token store (memory + `sessionStorage`)
- `src/features/<feature>` – API calls, hooks, components and pages per feature
- `src/components/ui` – shadcn/ui components; `src/components/layout` – app shell

## Development

Requirements: Node.js 24+ and a running API. From the repository root:

```bash
docker compose up -d api   # API on http://localhost:8080
cd frontend
npm ci
npm run dev                # http://localhost:5173
```

The dev server (and `npm run preview`) proxies `/api` to `http://localhost:8080`, so the app calls
the API on its own origin and no CORS setup is needed.

## Run in Docker

`docker compose up -d --build` from the repository root builds this folder's `Dockerfile`
and serves the UI at http://localhost:3000.

- Build stage: `node:24-alpine`, `npm ci`, `npm run build`.
- Runtime stage: `nginxinc/nginx-unprivileged` (non-root, port 8080) with [`nginx.conf`](nginx.conf):
  SPA fallback to `index.html`, `/api/` proxied to `http://api:8080`, long-lived cache for hashed
  `/assets/*`, `no-cache` for `index.html`, gzip and basic security headers.

## Configuration

| Variable            | Used by                   | Purpose                                                                                         |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------------------------- |
| `API_PROXY_TARGET`  | `npm run dev` / `preview` | API the `/api` proxy forwards to. Default `http://localhost:8080`.                              |
| `VITE_API_BASE_URL` | build (optional)          | API origin baked into the bundle. Default: same-origin `/api` (keep it unset to use the proxy). |
