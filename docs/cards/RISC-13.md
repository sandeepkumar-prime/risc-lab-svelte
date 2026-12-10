# RISC-13: Customers feature

Port the reference's customers feature to the new app, keeping every user flow and UI, with the customer service merged from RISC-9. Slice of RISC-1. Branch `card/RISC-13`.

## Assess, the card lead, 2026-12-10

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit 2 on Svelte 5, Node 24, `.nvmrc`). Branch `card/RISC-13` made from `origin/main` `9ac1056` (RISC-6, RISC-7, RISC-8, RISC-14 merged).
- Its own commands are in `.prime/facts.md` ("Target build and test"); unchanged by this card: `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (port 4317 or `BASE_URL`).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-13/ref`. Its gates are already in `.prime/facts.md` (RISC-6); nothing to add.

### Baseline (before the change)

- Target, pipeline on `main` `9ac1056` (run 48291738521, success): acceptance 35/35, build output 1/1, unit 374/374 (24 files), e2e 15/15. Unit re-run here on Node 24.22.3 in the worktree: 374/374.
- Reference behaviour record for this feature (black box, from RISC-6's green run at `cba2465`, 252/252): `e2e/customers.spec.ts` 18 tests (6 list, 12 Customer 360), `e2e/onboarding.spec.ts` 15 tests; also `/customers` rows in `mobile.spec.ts`, `resilience.spec.ts` (three title rows, corrupted-store recovery) and `shell-navigation.spec.ts` (nav, global search). The mock back end's customer endpoints are already ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8). The reference has no unit specs for the customer service or components.

### Change map

| Reference file | Lines | Uses | Target (proposed) |
|---|---|---|---|
| core/services/customer.service.ts + http-params.ts | 42 + 10 | HttpClient, rxjs | `src/lib/core/services/customer.ts` over RISC-11's `api` wrapper |
| features/customers/customers.module.ts | 42 | routes, profile resolver (toast "Could not open customer", back to list), pending-changes guard | `src/routes/(app)/customers/` with `+page`, `[id]/+page.ts` load, `onboard/` |
| customer-list.component.{ts,html} | 136 + 91 | page header, avatar, badge, risk score, pagination, skeleton, empty/error state, icon; status label, country name, flag, date; `errorMessage` | `customers/+page.svelte` |
| customer-detail.component.{ts,html} | 159 + 171 | the above plus tabs, modal, bar chart, bar list, money; auth (roles), confirm, toast, reference data | `customers/[id]/+page.svelte` |
| onboarding-wizard.component.{ts,html} | 245 + 218 | reactive forms, reference data (countries API), segment, risk scoring, pending-changes guard | `customers/onboard/+page.svelte` |

About 1,110 reference lines. Entry points: `/customers`, `/customers/:id`, `/customers/onboard`.

### Dependencies (none merged today)

- RISC-11 Auth (Ready for test design): the `api` request layer every service calls, session and roles, `errorMessage`, pending-changes guard, and the login page the e2e helper `app.login()` uses.
- RISC-15 Layout and shell (Ready): `app.login()` waits for the shell's "Account menu", so no customers e2e spec can run before it.
- RISC-12 toast, confirm, reference data (Offered); RISC-19 basic components and formatting (Ready to verify).
- **No card yet**: badge, status label and country name (slice 4 of RISC-14's agreed split, RISC-Q14) and the charts (bar chart, bar list; slice 3). All three customers pages use the badge and status label.
- Angular's `date` pipe has no port in RISC-19's six formatting functions; the first customers slice adds the formats it needs.

### Change readiness

`change.py --intent` could not measure a planned port of new files (it accepts only a package bump or existing files; log `.prime/tmp/RISC-13/change-readiness.log`). My judgement: **proceed with review**. The reference's 33 customers and onboarding e2e specs are black box and will notice a broken flow once they can run, but that is only after the dependencies above land.

### Side-by-side

Not runnable in Assess: there is no new code to run beside the old. Plan for Verify: run each slice's specs from `customers.spec.ts` and `onboarding.spec.ts`, plus the customers rows of `mobile`, `resilience` and `shell-navigation`, against both builds with `BASE_URL`, desktop and mobile.

### Is it one slice? (INVEST)

- Independent: no. It needs six cards first, two of which do not exist.
- Negotiable: yes.
- Valuable: yes, each page alone (list, profile, onboarding) is a flow a person can try.
- Estimable: as one card, no: three pages of different weight.
- Small: **no**. About 1,110 reference lines against the 400-line limit.
- Testable: yes, each page by its own reference specs (`--grep` on the unchanged files, as RISC-11 planned).

### Proposed split (the default of the question), in order

1. **Customer list**, with the customer service, the routes and the date formats. About 330 reference lines. Proof: the 6 "Customer list" specs, the `/customers` rows of mobile and resilience.
2. **Customer 360** (profile, tabs, risk override, freeze, KYC review, open case, the profile resolver). About 370 lines. Proof: the 12 "Customer 360" specs, the `/customers/C10001` resilience row.
3. **Onboarding wizard** with its pending-changes guard. About 465 lines, mostly markup; I keep it whole because a part of the wizard cannot be tried alone. Proof: the 15 onboarding specs.

Each starts after RISC-11, RISC-12, RISC-15, RISC-19 and the shared parts card are merged; slice 2 also needs the charts.

### Decisions for a person (the question)

1. Split RISC-13 into the three cards above, in that order, and close RISC-13. Default: yes.
2. The charts and the badge/status label/country name parts (slices 3 and 4 already agreed in RISC-Q14) have no card. Default: the card lead creates both in Ready, linked to RISC-1 and RISC-14.

On "OK" the next card lead creates the cards, linked to RISC-13 and RISC-1. Because none can be built before their dependencies merge, they go to Ready, not Ready to plan; a person moves them on.

### Decisions I took myself (SA-3)

- Based the branch on `origin/main` `9ac1056`, not the stale local `main` (`1f38791`).
- Asked the split now, from Ready to plan, rather than holding Plan: the answer needs no design.

### Gaps

- Exit criterion "one slice, or a person agreed its slices": not met yet; it is the question.
- The 33-spec count rests on RISC-6's run at `cba2465`; not re-run here.
