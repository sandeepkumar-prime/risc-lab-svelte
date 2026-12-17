# RISC-30: Customers, slice 2: customer 360 profile

Port the reference's customer profile page (`/customers/:id`): header and shortcuts, the six tabs, risk override, account freeze, periodic KYC review, open case, and the profile resolver (toast "Could not open customer", back to the list). Slice 2 of the customers split (RISC-Q26 on RISC-13). Slice 1 is RISC-29 (list, merged), slice 3 is RISC-13 (onboarding, merged). Slice of RISC-1. Branch `card/RISC-30`.

## Assess, the card lead, 2026-12-17

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit on Svelte 5, Node 24 from `.nvmrc`; this machine has Node 24).
- Branch `card/RISC-30` from `origin/main` `4f6489c` (the merge of RISC-13). The fetch worked; `origin/main` had nothing newer.
- Its own commands, as `.github/workflows/ci.yml` runs them (also `.prime/facts.md`, "Target build and test"): `npm ci`, `node --test tests/acceptance/*.test.mjs`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (three Playwright runs: `playwright.config.ts`, `playwright.pages.config.ts`, `playwright.onboarding.config.ts`).
- The e2e runs used this worktree's build served by `npx vite preview --port 4330` with `BASE_URL`, so they cannot meet another run on port 4317. Script: `.prime/tmp/RISC-30/baseline.sh` in the programme folder; logs in `.prime/tmp/RISC-30/logs/`.
- Reference (read only): `risc-lab` at `cba2465`, the person's working copy.

### Baseline (before the change), on `4f6489c`

| Step | Result |
|---|---|
| acceptance (`node --test tests/acceptance/*.test.mjs`) | 73 of 73 pass |
| `npm run check` | pass |
| `npm run typecheck:e2e` | pass |
| `npm run build` | pass |
| build output (`node --test tests/build/*.test.mjs`) | 2 of 2 pass |
| unit (`npm run test:unit`, Vitest, 84 files) | 1,307 of 1,307 pass |
| e2e main config (desktop and mobile) | 80 of 80 pass |
| e2e page specs config | 9 of 9 pass |
| e2e onboarding config | 16 of 16 pass |

1,487 of 1,487 pass. Pipeline: run [50068551169](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50068551169) on `4f6489c` (main), success.

### Change map

| Reference file (`cba2465`) | Lines | Uses | Target |
|---|---|---|---|
| `features/customers/customer-detail.component.ts` | 160 | tabs with counts, activity series, last-month volume and ratio, review overdue, open alerts, USD conversion with FX, completeReview (confirm, then PATCH, toast "Next review MMM y" via `toLocaleDateString`), override modal (busy, justification >= 10 chars), toggleFreeze (confirm with required reason when freezing), openCase (`/cases/new?customerId=`) | `src/routes/(app)/customers/[id]/+page.svelte`, pure logic in a small module beside it for unit tests |
| `features/customers/customer-detail.component.html` | 172 | PageHeader with crumbs and badge, shortcuts to `/screening?name&country` and `/transactions?customerId`, banners, Tabs, kv grid, BarChart, BarList, RiskScore, factor bars, accounts table, documents, alerts and cases lists, side card (flag, countryName), Modal; HasRole on Open case, Override, Freeze; DatePipe patterns `MMM y`, `MMM d, y`, `MMM d`; `money`; `number: '1.0-0'` | same page; every component is on main (RISC-19, RISC-27, RISC-28); `formatDate` and `statusLabel` in `src/lib/format.ts` |
| `features/customers/customers.module.ts` (`:id` route and `CustomerProfileResolver`) | about 20 | profile loaded before render; on error toast "Could not open customer" with `errorMessage`, navigate to `/customers`; `runGuardsAndResolvers: 'always'`; no title of its own, so the parent's `Customers · RiskGuard` stands (`app-routing.module.ts` line 20) | `src/routes/(app)/customers/[id]/+page.ts` load (or the page's own load state), replacing RISC-15's placeholder |
| `core/services/customer.service.ts` | 0 new | profile, completeReview, overrideRisk, setAccountStatus | already ported by RISC-29: `src/lib/core/services/customer.ts` |
| `ReferenceDataService.fx$` | 0 new | FX rates, live or fallback | already ported: `referenceData.fx()` in `src/lib/core/services/reference-data.ts` |

About 350 reference lines, all page code. Under the 400-line limit.

Entry points: `/customers/:id`; links into it from the customer list rows (RISC-29), the top bar's global search (RISC-15), the onboarding result's "View customer profile" (RISC-13). Mock back end: `GET` and `PATCH /api/customers/:id` are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8). What runs the program: a browser; no job or scheduler. A failed profile load leaves nothing behind: a toast and the list.

### Proof available (black box, reference specs, already byte-identical in `e2e/`)

- `e2e/customers.spec.ts`, describe "Customer 360": 12 tests. Ten can pass on this card alone. Two cannot until other pages are ported, because they check the page they land on:
  - "header shortcuts open screening and transactions for this customer" needs the transactions page (range label "of 24") and the screening page (results heading). Both are placeholders; no card yet.
  - "investigators can open a case directly from the profile" needs the new-case page to show the customer's name. Placeholder; no card yet.
- `e2e/ref-mobile.spec.ts`: "Mobile layout /customers/C10001 has no horizontal page scroll".
- `e2e/resilience.spec.ts`: smoke row `/customers/C10001` (heading `^Arash Fernandez`, no title check).
- `e2e/onboarding.spec.ts`: "a clean applicant is approved and becomes customer C10141" (left out by RISC-13 for this card).
- `e2e/shell-navigation.spec.ts`: "Top bar global search finds customers, alerts and cases and navigates to them" (deferred in `playwright.config.ts` since RISC-15). That list is pinned by RISC-15's acceptance test, so it runs through the pages config instead, as RISC-29 did.
- Own test already on main: `e2e/risc-15-routes.spec.ts` checks `/customers/C10001` has title `Customers · RiskGuard`, which matches the reference.

So 14 reference tests can be this card's proof, 2 wait for other pages.

### Dependencies

RISC-28 (badge, status label, has-role) and RISC-29 (list and customer service) are merged on `main`; so are RISC-12 (toast, confirm, reference data), RISC-19, RISC-27 and RISC-13. Nothing waits. No other repository is in this programme's brief beyond the read-only reference.

### Change readiness

`change.py --intent ... --files` (planned change): **proceed with review**. It could not compare base and head or run a canary because nothing is built yet, and no codebase assessment exists. Card: `.prime/tmp/RISC-30/readiness/changes/` in the programme folder. My judgement agrees: the 14 black-box specs would notice a broken profile.

### Side-by-side

The reference's record is its own e2e suite, green 252 of 252 at `cba2465` (RISC-6), which includes all 16 tests above. The new page does not exist yet, so nothing to compare in Assess. Planned: Test design runs the 14 on the new build (red now); Verify compares against the reference record. The one behaviour the specs cannot see well is the formatted text (dates, money, percentages, review-cycle sentence): Plan proposes a per-field comparison of the profile's text for a handful of seeded customers (low, critical with sanctions, no accounts, PEP) against the reference build, as RISC-12 and RISC-24 did with golden files.

### Is it one slice? (INVEST, `prime:slicing`)

- Independent: yes, its dependencies are merged.
- Valuable: a person can open a customer, read every tab, override, freeze, complete a review.
- Small: about 350 reference lines, one page.
- Testable: 14 reference specs plus own tests.

One slice. The split was agreed by the person in RISC-Q26.

### Decisions a person will need in Plan (proposed defaults)

1. The two specs that land on unported pages (header shortcuts; open case from the profile). Default: they stay left out by title, naming the transactions, screening and cases pages; this card proves the links themselves with its own tests (the exact URLs and query strings). Otherwise: this card waits until those pages exist.
2. Text side-by-side. Default: compare the profile's visible text with the reference build for about five seeded customers, as a golden file. Otherwise: rely on the reference specs alone.
3. Criteria (for Plan's question): the 14 reference tests pass unchanged; the profile's links and requests; the resolver's failure path; the text side-by-side; existing tests unchanged and passing (SA-2); the reference gates (`npm run check`, component style budget).
4. Consequence: contained (one page over the mock back end; its writes are the mock's).

Decisions taken myself: `toLocaleDateString` in the review toast is kept as the reference has it (browser time zone, not UTC), because the goal asks for behaviour kept. Standing answers read: none answers an item above (SA-2 settles that existing tests stay unchanged).

### Gaps

- The reference was not re-run here; its result rests on RISC-6's green run at `cba2465`.
- No side-by-side in Assess (nothing built yet).
- The dollar budget ($40) is ample for this card at its current spend.
