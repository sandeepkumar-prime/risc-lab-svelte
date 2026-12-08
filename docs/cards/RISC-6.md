# RISC-6: Characterisation baseline on the reference app

Slice of RISC-1 (migrate RiskGuard from Angular 15 to SvelteKit with Svelte 5).

## Assess, the card lead, 2026-12-08

### What I did

- Made branch `card/RISC-6` from `main` (`1f38791`) in a worktree in the scratch folder.
- Cloned the reference, https://github.com/sandeepkumar-prime/risc-lab, fresh into the scratch folder (`.prime/tmp/RISC-6/risc-lab`). The person's own working copy (`/Users/sandeep.kumar/Prime/risc-lab`) was only read with `git log`: it is at the same head. Nothing in risc-lab was changed; `git status` in the clone is clean after the runs.
- Ran the reference's own commands on Node 18.16.1 (`.nvmrc` says `v18`), Chrome 158 headless, macOS.

### Baseline: the reference at head `cba2465ce82b60efbbf43c87e4a29fa85fac1e48`

| Command | Result |
|---|---|
| `npm ci` | exit 0 |
| `CHROME_BIN=".../Google Chrome" npm run test:unit` | exit 0, `TOTAL: 200 SUCCESS` (200 of 200, 11 spec files) |
| `npm run test:e2e` | exit 0, `252 passed (2.7m)`, 0 failed, 0 flaky, 0 skipped; it started its own `ng serve` on 4317 (WebServer lines in the log) |
| `npm run build` | exit 0 (production build, within budgets) |
| `npm run typecheck:e2e` | exit 0 |

E2E per spec file: admin 16, alerts 25, auth 14, cases 22, customers 18, dashboard 11, mobile 20, onboarding 15, resilience 32, rules 11, sar 15, screening 21, shell-navigation 20, transactions 12 (total 252; mobile runs in the `mobile` project, the rest in `desktop`).

The full list of the 252 passing e2e tests (project, file:line, title), sorted, is in [RISC-6-e2e-baseline.txt](RISC-6-e2e-baseline.txt). Later cards can diff their own run against it.

Raw logs (not committed; the person may delete them): `<programme>/.prime/tmp/RISC-6/{npm-ci,unit,e2e,build,typecheck}.log`.

### Exit criteria

- The card's branch exists and is linked from the card: `card/RISC-6`, pushed to origin and linked on the card.
- The application's folder and its own test command are on the card: the application this card measures is the reference, risc-lab (fresh clone in the scratch folder; the person's copy at `/Users/sandeep.kumar/Prime/risc-lab`). Its commands are in the table above and in `.prime/facts.md` ("Build and test"). The target, risc-lab-svelte, holds only a README and has no test command yet.
- How many tests pass before the change: unit 200 of 200, e2e 252 of 252 (above). risc-lab-svelte has no tests (0).
- One slice: yes. It changes no application code; a person can try it by running the five commands above in a clone of the reference on Node 18 (`prime:slicing`: well under 400 lines, under a day, one small pull request).

### Reference gates

Written into `.prime/facts.md` ("Reference gates"): Karma + Jasmine on `src/**/*.spec.ts`, Playwright on `e2e/*.spec.ts` (desktop and Pixel 7 mobile, en-US, UTC), TypeScript strict with Angular strictTemplates, bundle budgets in `angular.json`, no linting, no coverage thresholds. The edit to `facts.md` is in the programme folder's working tree and is not committed (the programme repository is not this card's branch).

### Change map

- Lands in: `docs/cards/RISC-6.md` and `docs/cards/RISC-6-e2e-baseline.txt` on risc-lab-svelte only. No source, build or test files.
- Entry points: none (no application code changes).
- Test commands: the reference's five commands above, run in `<programme>/.prime/tmp/RISC-6/risc-lab`.

### Decisions I took (SA-3)

- Change readiness: proceed. The card changes only documents, so I did not run the full `prime:change-readiness` sweep; there is nothing it could break.
- Side-by-side run: not applicable yet. There is no new build to compare with the reference; this card produces the baseline later cards' side-by-side runs use (e2e via `BASE_URL`).
- Fresh clone rather than the person's working copy, so no `node_modules`, report or build output lands in their checkout.

### Unusual

- `.prime/facts.md` says the reference was verified green at `755d41a`. That commit is not in risc-lab's history (head is `cba2465`, its parent `52b5e85`). I added a line recording the re-run at `cba2465`; I did not remove the person's line.

### For Plan (each with my proposed default)

1. Criteria. Default: AC1 the card file records the unit and e2e counts at the reference's head commit on Node 18, with the commands to reproduce them; AC2 the list of passing e2e tests is committed as the baseline; AC3 nothing in risc-lab is changed.
2. Which reference commit is the baseline. Default: `cba2465` (head today), with the stray `755d41a` in facts corrected by a person.
3. Test design and build for a card that changes no code (my decision, SA-3, not asked). Default: the acceptance tests are a small check script in `docs/cards/` that re-runs the reference commands and compares counts and the e2e list against the baseline; no pipeline exists on risc-lab-svelte yet, so the card file says so.

## Plan, the card lead, 2026-12-08

### Checkpoint

- Asked one criteria question on the card (2026-12-08): criteria AC1 to AC4 as default, baseline commit `cba2465` as default, consequence `contained` as default. The card waits on a person; the claim is released by the ask.
- Reference gates: none carried over as criteria for this card, since it adds no code; listed in `.prime/facts.md` for the cards that build the new app.
- Next step, once answered: copy the criteria onto the card's description word for word, write `Consequence:` here, then the slim design and roadmap (a check script in `docs/cards/` that re-runs the reference commands and compares counts and the e2e list against `RISC-6-e2e-baseline.txt`), have it read fresh, and move to Ready for test design.
