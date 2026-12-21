# RISC-55: Dashboard, dashboard page

Card: port the old Dashboard page (risc-lab `cba2465`, `src/app/features/dashboard/dashboard.component.ts` and `.html`, 31 + 99 lines) to `src/routes/(app)/dashboard/+page.svelte`, a placeholder today (RISC-15, RISC-Q42).

## Assess, the card lead (ripley, lead-hardayal), 2026-12-21

### In one paragraph

Everything the page needs is on main: `dashboard.summary()` and its mock (RISC-24), the components (StatCard, BarList, LineChart, DonutChart, EmptyState, ErrorState, Badge, Avatar, PageHeader, Icon, HasRole), `withLoadState`, `relativeTime` and `isPast`. What is missing is the page itself and the reference's `e2e/dashboard.spec.ts` in the page-spec run. Of the 15 reference specs about the dashboard that this card can turn on, 14 fail on main today, all because the page is a placeholder. About 150 lines of page and 25 of e2e config: one slice.

Change readiness (`prime:change-readiness`, `--intent` with the page and `playwright.pages.config.ts`): **proceed with review**. Not "proceed" only because there is no codebase assessment, no measured CI gate and no canary for a planned change; nothing points at a risk. It notes `playwright.config.ts` usually changes with the page-spec config: here only its desktop `testIgnore` gets `dashboard.spec.ts` (see Change map). Card: `~/.readiness/work/changes/Port-the-reference-Dashboard-page-to-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-55/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte` (repository root), worktree `.prime/tmp/RISC-55/work` in the programme folder, branch `card/RISC-55` from main `ead3dc0` (pushed; linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/dashboard/dashboard.component.{ts,html}`, `core/services/compliance.service.ts` (`DashboardService.summary`: `GET /api/dashboard/summary`), `shared/load-state.ts`, `e2e/dashboard.spec.ts` (11 specs).

### Baseline (before the change)

Main `ead3dc0`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50739537626 (success): acceptance checks 129 of 129, build output 2 of 2, unit 2230 of 2230 in 111 files, e2e 115 (main config) + 49 (page specs) + 16 + 19 + 15 (the other three configs), none failed. Log: `.prime/tmp/RISC-55/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (all Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`, job `ci`. Local runs go in `mcr.microsoft.com/playwright:v1.65.2-noble` with the worktree at `/w` and `CI=1` (`.prime/facts.md`).

### Change map

- Lands in:
  - `src/routes/(app)/dashboard/+page.svelte` (17-line placeholder): the old component and template. Greeting built once when the page is made, from the browser's local hour (`< 12` morning, `< 18` afternoon, else evening) and the first word of `auth.user.name` (empty when no user); `<svelte:head>` title `Dashboard · RiskGuard` stays. Refresh button and "My queue" link (`/alerts?status=open&assignee=me`) in the page header. `withLoadState(dashboard.summary())`, made again by Refresh and by ErrorState's retry (the old `refresh$` with `switchMap`: only the latest load counts). Loading: four card skeletons and two panel skeletons. Error: ErrorState with the message. Data: four StatCards (labels, hints, icons, tones, links and query params as the old template; "Active cases" tone red when `overdueCases` is not 0, else violet), Alert volume (LineChart, unit "alerts", chip "Avg. handling <n>h"), Customer risk (DonutChart, colours `#10b981 #f59e0b #f97316 #ef4444`, caption "customers"), Alerts by scenario and Case pipeline (BarList), Top rules (30 days) table (rule code a link to `/rules/<id>` for `compliance_officer` and `admin`, plain text otherwise; FP rate `text-danger` over 70), SLA at risk (EmptyState "No SLA risks" when empty; each alert links to `/alerts/<id>` with Badge, customer, id · rule, "Overdue "/"Due " + relative time, `text-danger` when past; "View all" to `/alerts?status=open&sort=dueAt&dir=asc`), Recent activity (Avatar size 28, actor, details, action · entity · relative time; "Audit trail" link to `/admin/audit` for `compliance_officer` and `admin`).
  - `e2e/dashboard.spec.ts`: new, byte-identical to the reference's (its fixtures file is already identical: blob `a5d6fef`).
  - `playwright.config.ts`: `dashboard.spec.ts` joins the desktop project's `testIgnore`, as `cases.spec.ts` and the others did; the deferred list stays as RISC-15's acceptance test pins it.
  - `playwright.pages.config.ts`: a `dashboardSpecs` list (11 dashboard specs; auth's "signs in with e-mail and password and lands on the dashboard" and "a persona button signs in with one click"; the `/dashboard` smoke row; the `/dashboard` phone row) and two projects of their own (desktop over `dashboard.spec.ts`, `auth.spec.ts`, `resilience.spec.ts`; phone over `ref-mobile.spec.ts`), as RISC-51 did, since earlier cards' acceptance tests pin their own lists.
- Uses, on main: `dashboard.summary` (`src/lib/core/services/dashboard.ts`), `auth` (`auth.svelte.ts`), `withLoadState` (`src/lib/load-state.svelte.ts`), `relativeTime`, `isPast` (`src/lib/format.ts`), the components in `src/lib/components/`. Mock back end `GET /api/dashboard/summary` (`src/lib/core/mock/mock-api.ts`): nothing to add.
- Entry points: a person on `/dashboard` (where sign-in lands, the root redirect, the sidebar's first link, "Back to dashboard" on the not-found page). What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page shows the summary; it writes nothing. On failure the api's message shows in ErrorState with Retry; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's dashboard specs, run unchanged against the new app's main build (`ead3dc0`, Playwright image, retries 0) with a scratch config (`.prime/tmp/RISC-55/sbs-risc55.config.ts`, not committed); the reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all 15 pass.

| Spec | Reference `cba2465` | New app `ead3dc0` |
|---|---|---|
| `dashboard.spec.ts` "Dashboard" (11) | 11 pass | 11 fail |
| `auth.spec.ts` "signs in with e-mail and password and lands on the dashboard", "a persona button signs in with one click" | 2 pass | 2 fail |
| `resilience.spec.ts` "Smoke: every route renders without errors /dashboard" | pass | fail |
| `mobile.spec.ts` "/dashboard has no horizontal page scroll" (here `ref-mobile.spec.ts`) | pass | pass (on the placeholder) |

Input count 15, differences 14, one group: the page is a placeholder, so the greeting heading, stat cards, panels and buttons are missing. Example: "greets the signed-in user by first name": `getByRole('heading', { name: /^Good (morning|afternoon|evening), Priya$/, level: 1 })` not found. Log: `.prime/tmp/RISC-55/sbs-new.log` in the programme folder.

Not this card: shell-navigation's "every sidebar link opens its page with the right heading and document title" needs every feature page; it stays deferred.

### INVEST and slice (`prime:slicing`)

One slice. Size: about 150 lines of page and 25 of config and spec wiring, under the 400 limit; roadmap of four steps. Independent: needs only what is on main. Valuable and testable: the page a person lands on after sign-in, with 15 reference specs. No split.

### Decisions for Plan (each with my proposed default)

1. Criteria: the 15 specs pass unchanged in the page-spec run; the page's states and role rules match the old template (component tests); existing tests unchanged, check, build and pipeline green. Default: as in Plan's proposed criteria.
2. Known differences: none expected. Default: none, old quirks kept.
3. Consequence: contained (client-side page over the in-browser mock back end). Default: contained.

### Decisions I took (SA-3)

- Card branch moved to the latest main (`ead3dc0`, RISC-51 merged) before any commit; the person's checkout was at `b1d8136`.
- Local runs in Playwright's image (no Linux npm on this machine); push over HTTPS.
- `bin/prime-card` fails on this machine (its first line carries a Windows line ending); I read the card with `relay card get` and run the other `bin` scripts through `python3`.
