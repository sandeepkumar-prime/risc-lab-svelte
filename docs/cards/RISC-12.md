# RISC-12: Shared services: toast, confirm and reference data

Port the reference's toast, confirm and reference-data services (`core/services`, merged from RISC-9) to the new app, keeping behaviour. Before the first feature card. Slice of RISC-1. Branch `card/RISC-12`.

## Assess, the card lead, 2026-12-09

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node 24; RISC-7, merged). Branch `card/RISC-12` starts at `origin/main` `6589134`.
- Commands (README, `.github/workflows/ci.yml`): `npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit` (Vitest: `server` project in Node for `src/**/*.spec.ts`, `client` project in Chromium for `src/**/*.svelte.spec.ts`); `npm run test:e2e` (Playwright, builds and serves on 4317, or `BASE_URL`).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-12/risc-lab`. Its gates are already in `.prime/facts.md` (RISC-6); nothing new.

### Baseline (before the change)

| Check | Pipeline on main `6589134` (run 48256151258, success) | Local, worktree, Node 24.22.3 |
|---|---|---|
| Acceptance checks (RISC-7) | 17 of 17 pass | 17 of 17 pass |
| Build output | 1 of 1 | build passes |
| Unit (Vitest) | 2 of 2 | 2 of 2 |
| E2E (Playwright) | 3 of 3 | not run: port 4317 was held by another process, and this run could not set `BASE_URL` |

Logs: `.prime/tmp/RISC-12/baseline-*.log`, `main-pipeline-48256151258.log`.
The reference has **no unit specs** for these services. They are seen only through feature pages in the e2e specs.

### Change map

| Reference file | Lines | Angular ties | Target (proposed) |
|---|---|---|---|
| core/services/toast.service.ts | 40 | rxjs BehaviorSubject, Injectable | `src/lib/core/services/toast.svelte.ts`: a `$state` list, same `show/success/error/info/dismiss`, same ids, limits and timeouts |
| core/services/confirm.service.ts | 44 | rxjs Subject | `src/lib/core/services/confirm.svelte.ts`: `ask()` returns a Promise of `{ confirmed, comment }`; a new `ask` answers the open one "not confirmed" |
| core/services/reference-data.service.ts | 57 | HttpClient, rxjs timeout, shareReplay | `src/lib/core/services/reference-data.ts`: `countries()`, `fx()`, `users()` cached promises, 5 s timeout, same fallbacks; `countryName()`; the request function is a parameter so RISC-11's `api` layer serves `/api/users` |
| shared/components/overlay.components.ts | 75 | templates, ngModel, Angular animations | `src/lib/shared/components/ToastContainer.svelte`, `ConfirmDialog.svelte`, mounted once in `src/routes/+layout.svelte` (as `app.component.ts` mounts them) |
| shared/animations.ts (fade, slideIn) | 11 | @angular/animations | Svelte `fade`/`fly` transitions, same durations (150/120 ms; 200/150 ms, 24 px) |

About 230 reference lines, under the slice limit. Entry points: `toast.*`, `confirm.ask`, `referenceData.*`, used by about 30 feature components and the auth guards and error layer (RISC-11).

### Dependencies

- `core/mock/reference-data.ts` (`COUNTRIES`, 45 bundled countries) and the `Country`, `User` models: RISC-8 (Ready to plan). Only reference data needs them.
- `/api/users` is answered by the mock back end through RISC-11's request layer. RISC-11 needs this card's toast and confirm. To avoid a loop, reference data takes its request function as a parameter; RISC-11 wires it.
- The overlay UI uses `app-icon`, the `appAutofocus` directive and the global classes (`.toasts`, `.toast`, `.modal`, `.btn`, `.field`): RISC-14 (its split, question RISC-Q14, is open: its default puts "parts needing RISC-12" in a last slice; this card proposes to take the overlay UI itself).
- Toast and confirm services need nothing.

### Change readiness

`change.py --intent` (output `.prime/tmp/RISC-12/readiness/changes/`): **proceed with review**. The tool could not compare checks (no head yet, no area assessment). My judgement agrees: the services are small and the side-by-side harness below will notice a change in behaviour; a person should look at the overlay UI because every feature uses it.

### Side-by-side

Harness committed in `docs/cards/RISC-12-sbs/` with the old side's record `old.jsonl` (`driver.ts`, `adapter.ts`, `adapter-old.ts`, loader `register.mjs`/`hooks.mjs`, `stubs/`). Its relative paths assume the scratch layout: `sbs/` beside a `risc-lab/` clone at `cba2465` and the `work/` worktree (TypeScript is taken from `work/node_modules`; `npm install` in `sbs/` gives rxjs 7.8.1). It runs the reference's own service files unchanged (stubs only for `@angular/core` and `@angular/common/http`, a fake HTTP client, fake timers for toasts) through one adapter interface; a new adapter for the Svelte port plugs into the same driver.

- Run: `node --import sbs/register.mjs sbs/driver.ts <risc-lab clone> sbs/old.jsonl`.
- **392 inputs** recorded on the old side: 347 toast, 28 confirm, 17 reference data (fixtures from the reference's `e2e/fixtures`, errors, bad data, a server that never answers). Two runs gave identical output (`cmp`).
- Differences: not measurable yet (no new code). Measured in Build and Verify.

Behaviour the record pins, worth keeping in mind:
1. Toasts: ids from 1 per service; only the newest five are kept; default 4.5 s, errors 7 s, a given timeout used as is (0 too); a toast's timer still fires after it was dropped or dismissed, harmlessly.
2. Confirm: a second `ask` answers the first `{ confirmed: false, comment: '' }` without completing it; `resolve` with nothing open does nothing; the service passes the comment as given (the dialog trims it); an answer before anyone listens is lost.
3. Reference data: countries sorted with `localeCompare` (Åland after Afghanistan); bundled fallback (45) after any error, wrong shape or 5 s; FX falls back on `result != 'success'`, on error, on an unparseable date and after 5 s, and the fallback's `updatedAt` is the time the module loaded; each list is requested once and shared; `/api/users` is requested again after an error; `countryName` reads only the bundled list (so `AX`, live but not bundled, stays `AX`).

Known-differences draft (for Plan): (a) rxjs streams become `$state` and promises: intended, internal API only; (b) Angular animations become Svelte transitions with the same timings: intended, no visible change.

### E2E specs that touch this card

None can pass on this card alone: each reaches toasts, the dialog or reference data through a feature page. Proof falls to the feature cards: `resilience.spec.ts` ("confirmation dialogs focus their comment box"), `admin.spec.ts` (47 countries; offline fallback: 45 countries, "Fallback" FX), `onboarding.spec.ts:80`, `screening.spec.ts:119`, and the toast and confirm steps in alerts, cases, customers, rules, sar, screening, transactions and admin.

### Slice (INVEST)

- Independent: toast and confirm, yes; reference data after RISC-8; overlay UI after RISC-14's icon, autofocus and stylesheet.
- Valuable, can be tried: with the overlay UI, a person sees toasts and the confirm dialog (component tests, and the first feature card). Without it there is nothing to see.
- Small: about 230 reference lines plus tests. One slice.
- Testable: the side-by-side record (golden file) against the new services, and component tests for the dialog and toast list.

Judgement: **one slice**, the overlay UI included (a Plan item, because RISC-Q14 proposes otherwise).

### Decisions I took (SA-3)

- Characterise the old services by running their own source in Node with stubs, rather than through the old app's pages: it isolates this card's behaviour from features not yet ported.
- Base the branch on `origin/main` (`6589134`), not the stale local `main`.

### Decisions a person will need (Plan)

1. Criteria. Default: the new services reproduce every recorded old result; the overlay UI keeps markup, roles, texts and timings, checked by component tests; existing tests unchanged and green; check, typecheck, build and pipeline green.
2. Scope: this card ports the toast list and confirm dialog too, and reference data takes its request function as a parameter. Default: yes.
3. Consequence: contained (UI feedback and public reference data; no data, security or money).

### Gaps

- Local e2e not run (port 4317 busy, `BASE_URL` could not be set here); the pipeline's 3 of 3 on `6589134` stands as the baseline.

### Checkpoint

- Learned: Assess's exit criteria hold (branch linked, folder and commands above, baseline counted, one slice). The move to Ready to plan was refused: that stage is full (2 of 2: RISC-8, RISC-14). The "Assess done" comment was posted before the refusal.
- Decision: leave the card in Assess, release the claim, stop; working on Plan ahead of the move would bypass the stage limit.
- Open: RISC-Q14 on RISC-14 bears on Plan item 2 (who ports the overlay UI).
- Next step: when Ready to plan has room, a lead moves the card there (`prime-done RISC-12 --stage Assess --to "Ready to plan"` or `relay card move`), then starts Plan from "Decisions a person will need" above: design, roadmap, one question with the criteria, the scope item and the consequence mark.
