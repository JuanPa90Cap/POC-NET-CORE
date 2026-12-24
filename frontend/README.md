# PocNet web

React SPA for the PocNet API (auth + products).

Stack: Vite, React, TypeScript (strict), React Router, TanStack Query, react-hook-form + zod,
Tailwind CSS + shadcn/ui, Vitest + Testing Library + MSW, ESLint + Prettier.

## Scripts

| Command             | Purpose                             |
| ------------------- | ----------------------------------- |
| `npm run dev`       | Start the Vite dev server           |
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

## Configuration

`VITE_API_BASE_URL` (optional) – API origin. Defaults to same-origin `/api`.
