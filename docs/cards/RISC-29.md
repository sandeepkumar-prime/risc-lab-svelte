# RISC-29: Customers, slice 1: customer list with the customer service

Port the reference's customer list page (`/customers`) and its customer service to the new app, keeping every filter, sort, page and state the old page has. Slice 1 of the customers split (RISC-Q26 on RISC-13, answered 2026-12-14). Slice 2 is RISC-30 (customer 360 profile), slice 3 is RISC-13 (onboarding wizard). Slice of RISC-1. Branch `card/RISC-29`.

## Assess, the card lead, 2026-12-14

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit on Svelte 5, Node 24 from `.nvmrc`).
- Branch `card/RISC-29` made from `origin/main` `19bd306` (the person's local `main` was behind at `1f38791`; the branch was pointed at `origin/main` before any work).
- Its own commands, as `.github/workflows/ci.yml` runs them (also in `.prime/facts.md`, "Target build and test"): `npm ci`, `node --test tests/acceptance/*.test.mjs`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e`.
- Trap met: port 4317 was held by another process on this machine, so `npm run test:e2e` refused to start (as designed). The e2e run used this worktree's own build served by `npx vite preview --port 4329` and `BASE_URL=http://localhost:4329`. Script: `.prime/tmp/RISC-29/e2e.sh` in the programme folder.
- Reference (read only): `risc-lab` at `cba2465`, the person's working copy.

### Baseline (before the change), on `19bd306`

Local run, Node 24.22.3, scripts `.prime/tmp/RISC-29/baseline.sh` and `e2e.sh`, logs in `.prime/tmp/RISC-29/logs/`:

| Step | Result |
|---|---|
| acceptance (`node --test tests/acceptance/*.test.mjs`) | 45 of 45 pass |
| `npm run check` | pass |
| `npm run typecheck:e2e` | pass |
| `npm run build` | pass |
| build output (`node --test tests/build/*.test.mjs`) | 2 of 2 pass |
| unit (`npm run test:unit`, Vitest, 56 files) | 970 of 970 pass |
| e2e (Playwright, desktop and mobile, 8 reference specs deferred by title) | 33 of 33 pass |

1,050 of 1,050 pass. Pipeline: run 49244019776 on `19bd306` (main), success.

### Change map

| Reference file | Lines | Uses | Target (proposed) |
|---|---|---|---|
| `features/customers/customer-list.component.ts` | 136 | query-string filters (q, riskLevel, kycStatus, type, segment, flags, reviewDue, sort, dir, page, pageSize; defaults dropped from the URL), switchMap list load with retry, `errorMessage`, review-due rule (< now + 30 days) | `src/routes/(app)/customers/+page.svelte` (+ a small module for parse/update if the logic wants unit tests) |
| `features/customers/customer-list.component.html` | 91 | page header, icon, error state, skeleton, empty state, avatar, risk score, sort header, pagination (all on main, RISC-19); badge and `countryName` (RISC-28); `statusLabel` (RISC-27); `flag` (main, `src/lib/format.ts`); Angular `date: 'MMM d, y'` (no port yet) | same page |
| `core/services/customer.service.ts` | 42 | 7 calls: list, profile, onboard, completeReview, overrideRisk, setAccountStatus, transactions; `toParams` (main, `src/lib/core/services/http-params.ts`) | `src/lib/core/services/customer.ts`, on the `api` request layer (RISC-11) |
| `features/customers/customers.module.ts` (list route) | part of 42 | route `''`, title `Customers · RiskGuard` | replaces RISC-15's placeholder `src/routes/(app)/customers/+page.svelte` |
| Angular `DatePipe` (`'MMM d, y'`, en-US, UTC) | (framework) | used in about 40 places in 15 files, with 11 patterns, across the old app | `src/lib/format.ts` (see decisions) |

About 280 reference lines, plus a date formatter. Under the 400-line limit.

Entry points: `/customers` and its query string; the dashboard's "High-risk customers" link (`?riskLevel=high,critical`, dashboard card) and the sidebar link (RISC-15) land here. Mock back end: `GET /api/customers` and the other customer endpoints are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8).

### Proof available (black box, reference specs)

- `e2e/customers.spec.ts`, describe "Customer list": 6 tests (140 customers riskiest first; risk chips; flag chips; KYC, type and segment selects; search; empty state). The file also holds "Customer 360" (RISC-30); copy it byte-identical and keep the 360 tests deferred by title in `playwright.config.ts`, the mechanism RISC-11 and RISC-15 use.
- `e2e/mobile.spec.ts`: "Mobile layout /customers has no horizontal page scroll" (deferred on RISC-15's branch, to be undeferred here).
- `e2e/resilience.spec.ts`: the `/customers` row of "Smoke: every route renders without errors" (heading and title `Customers · RiskGuard`) and "stored data from an older seed version is replaced" (goes to `/customers`). The file is not on the target yet; the rest of it stays deferred.
- Not this card: the dashboard KPI drill-down (dashboard page), "Top bar global search ... navigates" (needs the profile, RISC-30), shell navigation heading checks (every page).

### Dependencies

- RISC-15 Layout and shell (Build): `app.login()` waits for the shell, and the `customers` placeholder route this card replaces. Not merged.
- RISC-27 Charts (Review): brings `statusLabel` into `src/lib/format.ts` (moved there by RISC-Q46). The list does not use charts. Not merged.
- RISC-28 Badge and country name (Ready to build, waits for RISC-27). Not merged.
- RISC-11, RISC-12, RISC-19, RISC-24: merged.

### Change readiness

`change.py --intent ... --files` (planned change, existing touched files only): **proceed with review**. It could not compare base and head or run a canary because nothing is built yet, and no codebase assessment exists. My judgement agrees: the six reference specs are black box and would notice a broken list once they can run.

### Side-by-side

Not runnable in Assess: the new page does not exist and the e2e specs need RISC-15's shell. Planned for Test design and Verify: (1) the reference's black-box specs above against both builds with `BASE_URL`; (2) for the date formatter, the old `formatDate` (Angular `@angular/common`, en-US) against the new function over every seeded date and each pattern, recorded as a golden file, as RISC-12 and RISC-24 did.

### Is it one slice? (INVEST, `prime:slicing`)

- Independent: no. Build needs RISC-15, RISC-27 and RISC-28 merged. Plan and Test design can go ahead now.
- Negotiable, Valuable (a person can open `/customers`, filter, sort and page), Estimable: yes.
- Small: yes, about 280 reference lines plus the formatter.
- Testable: yes, the six "Customer list" specs plus the mobile and smoke rows.

One slice. The split was agreed by the person in RISC-Q26.

### Decisions a person will need in Plan (proposed defaults)

1. Customer service scope. Default: port all seven calls now (42 lines), so RISC-30 and RISC-13 reuse it, each call proved by a unit test of the request it sends. Otherwise: only `list`, the rest added by the cards that use them.
2. Date formatting. Default: one `formatDate(value, pattern)` in `src/lib/format.ts` covering the 11 patterns the old app uses (en-US, UTC), proved side by side against Angular's own `formatDate`, so later pages reuse it. Otherwise: only `'MMM d, y'` here.
3. Order. Default: Plan and Test design go ahead now; Build starts when RISC-15, RISC-27 and RISC-28 are merged, and merges `main` first.
4. Criteria (for Plan's question): the six "Customer list" specs, the mobile `/customers` row and the two resilience rows pass unchanged; the customer service's requests; the date formatter's side-by-side; existing tests unchanged and passing (SA-2); the reference gates of `.prime/facts.md` (strict type checking via `npm run check`, no lint, no coverage threshold, component style budget).
5. Consequence: contained (a read-only list page over the mock back end; no data, security or money change).

### Gaps

- The 6-test count and reference behaviour rest on RISC-6's green run at `cba2465`; the reference was not re-run here.
- No side-by-side in Assess (see above).
