# PocNet design system

Synced read-only from the project sources. Only values found in the sources are recorded.

Sources read:
- `frontend/src/index.css` — project tokens (`:root`, `.dark`, `@theme inline`), base layer
- `frontend/components.json` — shadcn/ui config (style `radix-nova`, base color `neutral`, CSS variables, icons `lucide`)
- `frontend/src/components/ui/*.tsx` — component rules (button, badge, card, input, field, label, table, alert-dialog, dropdown-menu, skeleton, spinner, separator, sonner, textarea)
- `frontend/src/components/layout/*.tsx`, `frontend/src/components/form/*.tsx` — app-level patterns
- `frontend/node_modules/tailwindcss/theme.css` — Tailwind v4 defaults pulled in by `@import 'tailwindcss'` (only the values the components rely on)
- `frontend/node_modules/tw-animate-css/dist/tw-animate.css` — enter/exit animation defaults pulled in by `@import 'tw-animate-css'`

## Colors (light, `:root`)

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--background` | `oklch(1 0 0)` | Page background | `frontend/src/index.css` |
| `--foreground` | `oklch(0.145 0 0)` | Body text | `frontend/src/index.css` |
| `--card` | `oklch(1 0 0)` | Card surface | `frontend/src/index.css` |
| `--card-foreground` | `oklch(0.145 0 0)` | Text on cards | `frontend/src/index.css` |
| `--popover` | `oklch(1 0 0)` | Menus, dialogs, toasts | `frontend/src/index.css` |
| `--popover-foreground` | `oklch(0.145 0 0)` | Text in popovers | `frontend/src/index.css` |
| `--primary` | `oklch(0.205 0 0)` | Primary button fill, brand icon | `frontend/src/index.css` |
| `--primary-foreground` | `oklch(0.985 0 0)` | Text on primary | `frontend/src/index.css` |
| `--secondary` | `oklch(0.97 0 0)` | Secondary button, "Out of stock" badge | `frontend/src/index.css` |
| `--secondary-foreground` | `oklch(0.205 0 0)` | Text on secondary | `frontend/src/index.css` |
| `--muted` | `oklch(0.97 0 0)` | Hover fills, active nav item, skeleton, card footer (`/50`), app background (`/30`) | `frontend/src/index.css` |
| `--muted-foreground` | `oklch(0.556 0 0)` | Descriptions, metadata, dates | `frontend/src/index.css` |
| `--accent` | `oklch(0.97 0 0)` | Menu item highlight | `frontend/src/index.css` |
| `--accent-foreground` | `oklch(0.205 0 0)` | Text on accent | `frontend/src/index.css` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | Delete action, field errors, form alert | `frontend/src/index.css` |
| `--border` | `oklch(0.922 0 0)` | Borders, separators (applied to `*` in base layer) | `frontend/src/index.css` |
| `--input` | `oklch(0.922 0 0)` | Input borders | `frontend/src/index.css` |
| `--ring` | `oklch(0.708 0 0)` | Focus ring (used at `/50`), outline color (`outline-ring/50` on `*`) | `frontend/src/index.css` |
| `--chart-1` | `oklch(0.87 0 0)` | Chart series (unused by current screens) | `frontend/src/index.css` |
| `--chart-2` | `oklch(0.556 0 0)` | Chart series (unused) | `frontend/src/index.css` |
| `--chart-3` | `oklch(0.439 0 0)` | Chart series (unused) | `frontend/src/index.css` |
| `--chart-4` | `oklch(0.371 0 0)` | Chart series (unused) | `frontend/src/index.css` |
| `--chart-5` | `oklch(0.269 0 0)` | Chart series (unused) | `frontend/src/index.css` |
| `--sidebar` | `oklch(0.985 0 0)` | Sidebar surface (no sidebar component yet) | `frontend/src/index.css` |
| `--sidebar-foreground` | `oklch(0.145 0 0)` | Sidebar text | `frontend/src/index.css` |
| `--sidebar-primary` | `oklch(0.205 0 0)` | Sidebar active item | `frontend/src/index.css` |
| `--sidebar-primary-foreground` | `oklch(0.985 0 0)` | Text on sidebar primary | `frontend/src/index.css` |
| `--sidebar-accent` | `oklch(0.97 0 0)` | Sidebar hover | `frontend/src/index.css` |
| `--sidebar-accent-foreground` | `oklch(0.205 0 0)` | Text on sidebar accent | `frontend/src/index.css` |
| `--sidebar-border` | `oklch(0.922 0 0)` | Sidebar border | `frontend/src/index.css` |
| `--sidebar-ring` | `oklch(0.708 0 0)` | Sidebar focus ring | `frontend/src/index.css` |

## Colors (dark, `.dark`)

Declared but not toggled by any current screen (`@custom-variant dark (&:is(.dark *))`).

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--background` | `oklch(0.145 0 0)` | Page background | `frontend/src/index.css` |
| `--foreground` | `oklch(0.985 0 0)` | Body text | `frontend/src/index.css` |
| `--card` | `oklch(0.205 0 0)` | Card surface | `frontend/src/index.css` |
| `--card-foreground` | `oklch(0.985 0 0)` | Text on cards | `frontend/src/index.css` |
| `--popover` | `oklch(0.205 0 0)` | Popover surface | `frontend/src/index.css` |
| `--popover-foreground` | `oklch(0.985 0 0)` | Text in popovers | `frontend/src/index.css` |
| `--primary` | `oklch(0.922 0 0)` | Primary fill | `frontend/src/index.css` |
| `--primary-foreground` | `oklch(0.205 0 0)` | Text on primary | `frontend/src/index.css` |
| `--secondary` | `oklch(0.269 0 0)` | Secondary fill | `frontend/src/index.css` |
| `--secondary-foreground` | `oklch(0.985 0 0)` | Text on secondary | `frontend/src/index.css` |
| `--muted` | `oklch(0.269 0 0)` | Muted fill | `frontend/src/index.css` |
| `--muted-foreground` | `oklch(0.708 0 0)` | Secondary text | `frontend/src/index.css` |
| `--accent` | `oklch(0.269 0 0)` | Highlight | `frontend/src/index.css` |
| `--accent-foreground` | `oklch(0.985 0 0)` | Text on accent | `frontend/src/index.css` |
| `--destructive` | `oklch(0.704 0.191 22.216)` | Destructive | `frontend/src/index.css` |
| `--border` | `oklch(1 0 0 / 10%)` | Borders | `frontend/src/index.css` |
| `--input` | `oklch(1 0 0 / 15%)` | Input borders | `frontend/src/index.css` |
| `--ring` | `oklch(0.556 0 0)` | Focus ring | `frontend/src/index.css` |
| `--chart-1` | `oklch(0.87 0 0)` | Chart series | `frontend/src/index.css` |
| `--chart-2` | `oklch(0.556 0 0)` | Chart series | `frontend/src/index.css` |
| `--chart-3` | `oklch(0.439 0 0)` | Chart series | `frontend/src/index.css` |
| `--chart-4` | `oklch(0.371 0 0)` | Chart series | `frontend/src/index.css` |
| `--chart-5` | `oklch(0.269 0 0)` | Chart series | `frontend/src/index.css` |
| `--sidebar` | `oklch(0.205 0 0)` | Sidebar surface | `frontend/src/index.css` |
| `--sidebar-foreground` | `oklch(0.985 0 0)` | Sidebar text | `frontend/src/index.css` |
| `--sidebar-primary` | `oklch(0.488 0.243 264.376)` | Sidebar active item (the only chromatic non-destructive value in the system) | `frontend/src/index.css` |
| `--sidebar-primary-foreground` | `oklch(0.985 0 0)` | Text on sidebar primary | `frontend/src/index.css` |
| `--sidebar-accent` | `oklch(0.269 0 0)` | Sidebar hover | `frontend/src/index.css` |
| `--sidebar-accent-foreground` | `oklch(0.985 0 0)` | Text on sidebar accent | `frontend/src/index.css` |
| `--sidebar-border` | `oklch(1 0 0 / 10%)` | Sidebar border | `frontend/src/index.css` |
| `--sidebar-ring` | `oklch(0.556 0 0)` | Sidebar focus ring | `frontend/src/index.css` |

## Theme mapping (`@theme inline`)

Every `--color-<name>` maps 1:1 to the raw variable above (`--color-background: var(--background)` … `--color-sidebar-ring: var(--sidebar-ring)`, 31 entries), so Tailwind utilities `bg-primary`, `text-muted-foreground`, `ring-ring` etc. resolve to the active theme.

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--color-*` (31) | `var(--<name>)` | Tailwind color utilities | `frontend/src/index.css` |

## Typography

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--font-sans` | `'Geist Variable', sans-serif` | Whole app (`html { @apply font-sans }`); Geist self-hosted via `@fontsource-variable/geist` | `frontend/src/index.css` |
| `--font-heading` | `var(--font-sans)` | Card and dialog titles (`font-heading`) | `frontend/src/index.css` |
| `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace` | Tailwind default, not used by current screens | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-xs` | `0.75rem` (line-height `calc(1 / 0.75)`) | Badges, row descriptions | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-sm` | `0.875rem` (line-height `calc(1.25 / 0.875)`) | Buttons, labels, table, card body, inputs ≥ md | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-base` | `1rem` (line-height `calc(1.5 / 1)`) | Card title, inputs < md | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-lg` | `1.125rem` (line-height `calc(1.75 / 1.125)`) | State message heading | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-xl` | `1.25rem` (line-height `calc(1.75 / 1.25)`) | Auth card heading | `frontend/node_modules/tailwindcss/theme.css` |
| `--text-2xl` | `1.5rem` (line-height `calc(2 / 1.5)`) | Page title (`PageHeader` h1) | `frontend/node_modules/tailwindcss/theme.css` |
| `--font-weight-medium` | `500` | Buttons, labels, links, card titles | `frontend/node_modules/tailwindcss/theme.css` |
| `--font-weight-semibold` | `600` | Page titles, brand | `frontend/node_modules/tailwindcss/theme.css` |
| `--tracking-tight` | `-0.025em` | Page titles, brand | `frontend/node_modules/tailwindcss/theme.css` |
| `--leading-snug` | `1.375` | Card title, field labels | `frontend/node_modules/tailwindcss/theme.css` |

Numbers use `tabular-nums` (price, stock, pagination).

## Spacing

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--spacing` | `0.25rem` | Base unit for all spacing utilities (`p-2` = 0.5rem) | `frontend/node_modules/tailwindcss/theme.css` |
| `--card-spacing` | `--spacing(4)` (sm card: `--spacing(3)`) | Card padding and gap | `frontend/src/components/ui/card.tsx` |

Observed rhythm: page container `max-w-6xl px-4 sm:px-6 py-6 sm:py-8`; header height `h-14`; field group gap `gap-5`; page header bottom margin `mb-6`; list card gap `gap-3`.

## Radius

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--radius` | `0.625rem` | Base radius | `frontend/src/index.css` |
| `--radius-sm` | `calc(var(--radius) * 0.6)` | Small elements | `frontend/src/index.css` |
| `--radius-md` | `calc(var(--radius) * 0.8)` | Nav links, skeleton, small buttons | `frontend/src/index.css` |
| `--radius-lg` | `var(--radius)` | Buttons, inputs, form alert | `frontend/src/index.css` |
| `--radius-xl` | `calc(var(--radius) * 1.4)` | Cards, alert dialog | `frontend/src/index.css` |
| `--radius-2xl` | `calc(var(--radius) * 1.8)` | Unused | `frontend/src/index.css` |
| `--radius-3xl` | `calc(var(--radius) * 2.2)` | Unused | `frontend/src/index.css` |
| `--radius-4xl` | `calc(var(--radius) * 2.6)` | Badges (pill) | `frontend/src/index.css` |

## Shadows

No project shadow tokens. Cards and dialogs use a 1px ring (`ring-1 ring-foreground/10`) instead of a shadow. Tailwind defaults available:

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--shadow-xs` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` | Not used by current components | `frontend/node_modules/tailwindcss/theme.css` |
| `--shadow-sm` | `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)` | Not used by current components | `frontend/node_modules/tailwindcss/theme.css` |
| `--shadow-md` | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` | Not used by current components | `frontend/node_modules/tailwindcss/theme.css` |

## Motion

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--default-transition-duration` | `150ms` | `transition-colors` / `transition-all` on buttons, inputs, rows | `frontend/node_modules/tailwindcss/theme.css` |
| `--default-transition-timing-function` | `cubic-bezier(0.4, 0, 0.2, 1)` | Same transitions | `frontend/node_modules/tailwindcss/theme.css` |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | Available easing | `frontend/node_modules/tailwindcss/theme.css` |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Available easing | `frontend/node_modules/tailwindcss/theme.css` |
| `--animate-pulse` | `pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite` | Skeleton, route progress bar | `frontend/node_modules/tailwindcss/theme.css` |
| `--animate-spin` | `spin 1s linear infinite` | Spinner (pending submit/delete) | `frontend/node_modules/tailwindcss/theme.css` |
| `--animate-in` / `--animate-out` | `enter`/`exit` `.15s ease` defaults | Dialog and menu open/close (`fade-in-0`, `zoom-in-95`) | `frontend/node_modules/tw-animate-css/dist/tw-animate.css` |

- Alert dialog overrides duration to `duration-100` (100ms), fade + zoom 95%; overlay fades with `backdrop-blur-xs`.
- Button press: `active:translate-y-px`.
- Stagger: none.
- Reduced motion: no `prefers-reduced-motion` / `motion-reduce:` handling found in the sources.

## Component rules

- Button (`button.tsx`): radius `rounded-lg`, `text-sm font-medium`; sizes `xs h-6`, `sm h-7`, `default h-8`, `lg h-9`, icon `size-8`. Variants: `default` (primary fill, hover `/80`), `outline` (border + background, hover muted), `secondary`, `ghost`, `destructive` (tinted `bg-destructive/10 text-destructive`, not solid), `link`. Focus: `ring-3 ring-ring/50` + `border-ring`. Disabled: `opacity-50`.
- Input (`input.tsx`): `h-8 rounded-lg border-input px-2.5`, `text-base` → `md:text-sm`; same focus ring; invalid: `border-destructive ring-destructive/20`.
- Field (`field.tsx`): vertical label → control → description/error, `gap-2`; groups `gap-5`; error `text-sm text-destructive` with `role="alert"`.
- Card (`card.tsx`): `rounded-xl bg-card ring-1 ring-foreground/10`, padding `--card-spacing`; footer `border-t bg-muted/50`.
- Table (`table.tsx`): `text-sm`, header `h-10 font-medium`, cells `p-2`, rows `border-b hover:bg-muted/50`, wrapped in `overflow-x-auto`.
- Badge (`badge.tsx`): pill `rounded-4xl h-5 px-2 text-xs font-medium`; variants default, secondary, destructive (tinted), outline.
- Alert dialog (`alert-dialog.tsx`): centered, `max-w-xs` → `sm:max-w-sm`, `rounded-xl p-4`; footer `bg-muted/50 border-t`, buttons stack (`flex-col-reverse`) on mobile, right-aligned on ≥ sm.
- Dropdown menu: account menu (email label, Profile, Log out), `w-56`, aligned end.
- Skeleton: `animate-pulse rounded-md bg-muted`. Spinner: lucide `Loader2` `size-4 animate-spin`, `role="status"`.
- Toasts: sonner, `--normal-bg: var(--popover)`, `--border-radius: var(--radius)`.
- App shell (`components/layout`): sticky top header `h-14` with brand (lucide `Boxes`) + nav (Products, Profile) + user menu; `bg-background/90 backdrop-blur`; content `max-w-6xl`; skip link; product list = table ≥ md, stacked cards < md; pagination with "Rows per page" select and prev/next icon buttons.
- Icons: lucide, `size-4` inside buttons.

## Accessibility observations (measured from the tokens above)

- `--muted-foreground` on `--background`: 4.73:1 (AA pass). On `--muted`: 4.34:1 — fails AA for small text.
- `--destructive` on `--background`: 4.76:1 (pass). On `bg-destructive/10` (badge, destructive button, form alert): ≈4.4:1 — borderline fail for `text-sm`.
- Focus ring `--ring` (`oklch(0.708 0 0)`) on white: 2.59:1, and it is applied at 50% opacity — below the 3:1 non-text contrast target for a focus indicator.
