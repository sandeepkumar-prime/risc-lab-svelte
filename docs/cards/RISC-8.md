# RISC-8: Core models and utils

Port the reference's `src/app/core/models`, `core/utils` and `core/mock` to the new app, keeping their behaviour and tests. Slice of RISC-1. Branch `card/RISC-8`.

## Assess, the card lead, 2026-12-09

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte`. On `main` (`1f38791`) it still holds only `README.md`; the SvelteKit app, its test runner (Vitest) and its pipeline come with RISC-7 (now in Plan, criteria agreed).
- The application's own test command, once RISC-7 lands: `npm run test:unit` (Vitest, run once), with `npm run check` for types. Agreed in RISC-7's criteria AC3 and AC4.
- Reference (read only): `risc-lab` at `cba2465`, cloned fresh to `.prime/tmp/RISC-8/risc-lab`.

### Baseline (before the change)

- Target: **0 of 0** tests pass: no test command exists on `main` at `1f38791` (it arrives with RISC-7).
- Reference: the folders in scope carry **182 of the reference's 200 unit specs** (10 spec files), all passing at `cba2465` on Node 18: 200/200 in RISC-6's re-run (`.prime/tmp/RISC-6/final/rerun-unit.log`, "TOTAL: 200 SUCCESS"; also in `.prime/facts.md`).

| Spec file | Specs |
|---|---|
| utils/fuzzy-match.spec.ts | 13 |
| utils/risk-scoring.spec.ts | 22 |
| utils/rule-engine.spec.ts | 17 |
| utils/workflow-prng.spec.ts | 13 |
| mock/seed.spec.ts | 14 |
| mock/mock-db.service.spec.ts | 6 |
| mock/mock-api.auth-dashboard.spec.ts | 18 |
| mock/mock-api.alerts-cases.spec.ts | 32 |
| mock/mock-api.customers.spec.ts | 17 |
| mock/mock-api.compliance.spec.ts | 30 |
| **Total** | **182** |

### Change map

| Reference file | Lines | Angular ties | Target |
|---|---|---|---|
| core/models/index.ts | 388 | none (types only) | `src/lib/core/models/index.ts`, unchanged |
| core/utils/{fuzzy-match,prng,risk-scoring,rule-engine,workflow}.ts | 380 | none | `src/lib/core/utils/`, unchanged |
| core/mock/{seed,reference-data}.ts | 682 | none | `src/lib/core/mock/`, unchanged |
| core/mock/mock-db.service.ts | 93 | `@Injectable` (2 lines) | `src/lib/core/mock/`, decorator removed |
| core/mock/mock-api.ts | 880 | `HttpParams` as the query type (`.get()` only) | `src/lib/core/mock/`, `URLSearchParams` (same `.get()`) |
| core/mock/fake-backend.interceptor.ts | 48 | Angular HTTP interceptor, rxjs | **not this card**: it is the HTTP layer; belongs with RISC-10 (guards and interceptors) |
| testing/api-harness.ts (test helper) | 89 | `HttpParams` | `src/testing/api-harness.ts`, `URLSearchParams`, import paths |
| the 10 spec files above | 1,321 | none (Jasmine `describe/it/expect`, `toBeCloseTo`) | beside their sources, **byte-identical** |

Entry points: `buildSeed()` (seed.ts), `MockDbService` and `MockApi.handle()` (the mock back end), and the pure functions in utils. Test command: `npm run test:unit`. Hand-written change: about 15 lines; the rest is a copy.

### Feasibility trial (scratch, not on the branch)

`.prime/tmp/RISC-8/trial`: the three folders and the harness copied from the reference, the three edits above applied, the interceptor left out; Vitest 5.1.2 with `globals: true` and jsdom, TypeScript 6.0.3 with the reference's strict flags, Node 24.22.3.

- `vitest --run`: **182 of 182 passed**, every spec file unchanged (`.prime/tmp/RISC-8/trial-unit.json`).
- `tsc --noEmit` with `strict`, noImplicitOverride, noPropertyAccessFromIndexSignature, noImplicitReturns, noFallthroughCasesInSwitch: no errors (`trial-tsc.log`).
- `git diff --no-index` of the trial against the reference: models and utils identical; mock: 4 lines in, 7 out, plus the interceptor removed.

### Side-by-side (first draft)

The old and new code are the same source apart from the edits above, and the 182 reference specs are the behaviour record. The environment axis was swept with the trial: **182 of 182** under TZ=Pacific/Kiritimati with locale ar_EG (non-Latin digits) and under TZ=America/Los_Angeles with hi_IN (`trial-unit-kiritimati-ar.json`, `trial-unit-la-hi.json`). The code formats numbers and dates with explicit `en-US`, so the host locale does not reach it.

Known-differences draft (for Plan):
1. The query object is `URLSearchParams` instead of Angular's `HttpParams`. Same `.get()` (first value or null). Source: the change. Reach: API only (the mock back end's callers). Direction: different, no observable change for the inputs the specs and the app use. Proposed category: intended.
2. `MockDbService` is a plain class, not an Angular root-injected service; one instance per app must be arranged by the caller (RISC-9). Reach: API only. Proposed category: intended.

### Slice (INVEST)

- Independent: needs RISC-7's scaffold (test runner) on `main` first; otherwise stands alone. No other card needs to land.
- Negotiable: where the files go and how the specs run are open.
- Valuable: the mock back end and domain logic every page needs, with 182 of 200 reference specs passing on the new app.
- Estimable: done = the specs pass unchanged; the trial already showed it.
- Small: **over the 400-line limit by volume** (about 2,400 lines of source copied), but the hand-written change is about 15 lines, readable as a diff against the reference. No split by file meets the limit either (mock-api.ts alone is 880 lines), and a split would add a full review and verify pass to a programme due 2026-12-18 (risk RISC-2). Proposed: keep one slice; the person decides at Plan.
- Testable: by the 182 reference specs, unchanged, and the type check.

### Decisions I took (SA-3)

- Place the code under `src/lib/core/` (SvelteKit's `$lib`), the harness at `src/testing/`, so the specs' relative imports stay byte-identical.
- Run the specs that use the DOM (`mock-db.service.spec.ts` needs `localStorage` and `window`) in a browser-like environment; Plan settles whether that is RISC-7's Chromium project or jsdom.
- Wait for RISC-7 to merge, then base this branch on `main`, rather than stacking on `card/RISC-7`.

### Decisions a person will need (Plan)

1. Criteria.
2. Keep as one slice, and move `fake-backend.interceptor.ts` to RISC-10.
3. Consequence mark.

### Gaps

- No target test command or pipeline on `main` yet: the baseline is 0 of 0 and the pipeline arrives with RISC-7. Test design cannot run until RISC-7 is merged.
- The reference's 182 specs were not re-run by this card on Node 18; the count rests on RISC-6's re-run log at the same commit `cba2465`.

## Checkpoint, the card lead, 2026-12-09

- Where: Assess done; the card waits in Ready to plan because Plan is full (limit 1, held by RISC-7). The relay refused the move into Plan.
- Next step: when Plan has room, claim, move to Plan, write the design and ask one question (the three items under "Decisions a person will need").
- Draft criteria for that question (a person's to agree; not criteria until then):
  - AC1 `src/lib/core/models`, `src/lib/core/utils` and `src/lib/core/mock` hold the reference's files from `cba2465`; `git diff --no-index` against the reference shows only the framework edits (no `@angular` or `rxjs` import remains), and `fake-backend.interceptor.ts` is left to the guards and interceptors card.
  - AC2 The reference's 10 spec files for these folders are in the app unchanged (byte-identical), and `npm run test:unit` passes them with the existing tests unchanged.
  - AC3 `npm run check` passes with the strict flags agreed in RISC-7.
  - AC4 The same specs pass with the time zone and locale changed (a second run under a UTC+14 zone and a non-Latin-digit locale), in the pipeline.
- Draft design: copy the folders, apply the three edits, port `api-harness.ts`; run DOM specs in a browser-like environment (choose between RISC-7's Chromium project and jsdom at Plan, by which RISC-7 ships). Roadmap: 1 tests (copy specs, harness, pipeline env run) and draft pull request; 2 copy sources; 3 edits; 4 run all commands and the pipeline; 5 ready.
- Proposed consequence: contained (code that only the app's own mock back end uses; no data, security, money or other teams' code).
- Trial and logs: `.prime/tmp/RISC-8/trial*`.
