# RISC-13: Customers feature, slice 3: onboarding wizard

Port the reference's onboarding wizard to the new app, keeping every user flow and its pending-changes guard. Slice 3 of the customers split (RISC-Q26, decided 2026-12-11). Slices 1 and 2 are RISC-29 (customer list with the customer service) and RISC-30 (customer 360 profile). Slice of RISC-1. Branch `card/RISC-13`.

## Rescoped 2026-12-11

The card was first assessed for all three customer pages (about 1,110 reference lines). After RISC-Q26 the card is the onboarding wizard only. The customer list and the customer 360 profile moved to RISC-29 and RISC-30. The Assess below is for the wizard alone.

## Assess, the card lead, 2026-12-10, narrowed 2026-12-11

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit 3 on Svelte 5, Node 24, `.nvmrc`). Branch `card/RISC-13` made from `origin/main` `9ac1056`. Main has moved on since; rebase or merge main before Build.
- Its own commands are in `.prime/facts.md` ("Target build and test"): `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (port 4317 or `BASE_URL`).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-13/ref`.

### Baseline (before the change)

- Reference behaviour record for the wizard (black box, from RISC-6's green run at `cba2465`, 252/252): `e2e/onboarding.spec.ts`, 15 tests. Also the `/customers` rows of `mobile.spec.ts` and `resilience.spec.ts` that cover the onboarding route, if any.
- The mock back end's customer endpoints are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8).

### Change map

| Reference file | Lines | Uses | Target (proposed) |
|---|---|---|---|
| features/customers/onboarding-wizard.component.{ts,html} | 245 + 218 | reactive forms, reference data (countries API), segment, risk scoring, pending-changes guard | `src/routes/(app)/customers/onboard/+page.svelte` |
| features/customers/customers.module.ts (onboarding route only) | part of 42 | route, pending-changes guard | `src/routes/(app)/customers/onboard/` |

About 465 reference lines, mostly markup. This is above the 400-line limit. It is kept whole because part of the wizard cannot be tried alone. Plan should confirm this is still the right call.

### Dependencies

- RISC-11 Auth: the `api` request layer, session and roles, `errorMessage`, the pending-changes guard, and the login page that the e2e helper `app.login()` uses. Done (merged 40e15b8).
- RISC-15 Layout and shell: `app.login()` waits for the shell's "Account menu", so no onboarding e2e spec can run before it. In Build now.
- RISC-12 toast, confirm, reference data. Done.
- RISC-19 basic components and formatting. Done.
- RISC-29 customer list with the customer service: the wizard likely creates customers through the customer service. Confirm in Plan.
- RISC-28 badge, status label and country name: not used by the wizard as far as the reference shows; confirm in Plan.
- RISC-27 charts: not used by the wizard. Not a dependency.

### Change readiness

`change.py --intent` could not measure a planned port of new files. My judgement: proceed with review. The 15 onboarding specs are black box and will notice a broken flow once they can run, which is only after RISC-15 and RISC-29 land.

### Side-by-side

Not runnable in Assess. For Verify, run `onboarding.spec.ts` against both builds with `BASE_URL`, desktop and mobile.

### Is it one slice? (INVEST)

- Independent: no. It needs RISC-15 and RISC-29 merged first.
- Negotiable: yes.
- Valuable: yes, a person can try the wizard alone.
- Estimable: yes, one page and its guard.
- Small: no, about 465 reference lines against the 400-line limit. Kept whole on purpose (see Change map).
- Testable: yes, by the 15 onboarding specs.

### Decisions

- The split (RISC-Q26) is decided: this card is slice 3, the wizard.
- The size over the 400-line limit is accepted for this card unless Plan finds a clean cut.

### Gaps

- The 15-spec count rests on RISC-6's run at `cba2465`; not re-run here.
- Criteria are for a person to write at Plan, for the wizard only.
