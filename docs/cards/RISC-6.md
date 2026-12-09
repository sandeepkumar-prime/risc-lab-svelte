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

### Answer (RISC-Q5, sandeep.kumar, 2026-12-08, all defaults)

Criteria, copied word for word onto the card's description:

- AC1 Card file records risc-lab's unit, e2e, build and e2e typecheck commands and results at the baseline commit on Node 18.
- AC2 The passing e2e test list is committed beside it.
- AC3 risc-lab is unchanged.
- AC4 Reference gates are listed in programme facts; none applies here (no code).

Baseline commit: `cba2465` (risc-lab head). The stray `755d41a` line in `.prime/facts.md` stays as the person wrote it; the re-run line beside it records `cba2465`.

Consequence: contained (documents only, no data, security or money, so one verifier)

### Design

The work product already exists from Assess (the baseline section above and `RISC-6-e2e-baseline.txt`). What is left is proof that it meets AC1 to AC4, in a form a reviewer and verifier can re-run. One POSIX shell script, `docs/cards/RISC-6-check.sh`, holds four acceptance tests, one function per criterion, named by number:

- `AC1_card_file_records_baseline_results`: the card file names commit `cba2465`, Node 18, and each of the four commands (`npm run test:unit`, `npm run test:e2e`, `npm run build`, `npm run typecheck:e2e`) with its result (200 of 200, 252 passed, exit 0, exit 0). With `--rerun <risc-lab clone>` it also checks the clone is at `cba2465`, runs the four commands on Node 18 into the scratch folder, and compares the counts with the card file.
- `AC2_e2e_list_committed_beside_card_file`: `docs/cards/RISC-6-e2e-baseline.txt` is tracked at HEAD, has 252 entries with no duplicates, and its per-file counts match the card file's table. With `--rerun` it rebuilds the list from Playwright's JSON report and diffs it with the committed one.
- `AC3_risc_lab_unchanged`: the fresh clone is clean at `cba2465`, `origin`'s `main` still contains `cba2465`, the person's copy (read only) has `HEAD` at `cba2465`, and the card branch's diff from `main` touches only `docs/cards/` (detail in Fresh reader, finding 1).
- `AC4_reference_gates_in_facts_none_applies`: `.prime/facts.md` in the programme folder has the "Reference gates" list (unit runner, e2e runner, type checking, bundle budgets, linting and coverage), and the card file says none applies to this card.

The script takes the paths as arguments (no variables hidden in the environment), prints `PASS`/`FAIL` per test and exits non-zero on any failure. Default mode is fast (reads files and git only, seconds); `--rerun` is the slow side-by-side proof (about 4 minutes).

Before the build the tests must fail where the product is not yet there. The documents already exist, so the tests would pass at once; to show each test can fail, Test design runs each against a deliberately broken copy in the scratch folder (a sensitivity check per `prime:evidence`: drop a count, delete a line from the list, dirty the clone, remove the gates heading) and records the failures.

### Roadmap

1. Test design: write `RISC-6-check.sh` with the four tests; run the sensitivity check on broken copies; commit the script before any other change; open the draft pull request.
2. Build: fix whatever the fast run finds in the card file or list (if anything); run `--rerun` against the scratch clone; record the output in the card file.
3. Build: link the draft pull request, mark it ready, move to Ready for review.

### Decisions I took

- Acceptance tests as a shell script, not a test framework: risc-lab-svelte has no package or test runner yet, and adding one for documents would be scope the later cards decide.
- `--rerun` is optional in the script but run once in Build, since AC1's results must be reproducible, not only written down.
- No pipeline: risc-lab-svelte has no CI configuration (only `README.md` and `docs/`). The pipeline criteria of Test design and Build cannot be met for a reason outside this card; the card's proof is the script's recorded output. Adding CI belongs to the card that scaffolds the SvelteKit app.
- AC3 checks the person's copy only by reading it (`git -C ... rev-parse`, `status`). Its uncommitted changes are the person's and are reported as a note, not a failure.

### Gaps and open items

- `.prime/facts.md` holds the reference gates and the re-run line in the programme folder's working tree, not committed. AC4 reads that working tree. Committing the programme folder is the person's, not this card's.

### Fresh reader

No specialists are listed in my brief, so no fresh reader was available. I re-read the design against AC1 to AC4 in a later turn, checking it against the files and repositories it reads. Findings, each resolved:

1. AC3 as first written would fail for a reason that is not the card's. The person's copy `/Users/sandeep.kumar/Prime/risc-lab` is at `cba2465` but has an uncommitted change to `angular.json` (`git diff --stat`: 1 file, 2 insertions, 1 deletion). This card only ever read that copy (`git log`, `status`, `rev-parse`, `diff --stat`), and all runs were in the fresh clone. Resolved: `AC3_risc_lab_unchanged` checks (a) the scratch clone is clean at `cba2465` after the runs, (b) `origin`'s `main` still contains `cba2465` (no push from this card), (c) the card branch's diff from `main` touches only `docs/cards/`, and (d) the person's copy's `HEAD` is `cba2465`; its uncommitted changes are printed as a note, not a failure. The sensitivity check dirties a copy of the clone, never the clone or the person's copy.
2. AC1 `--rerun` needs Chrome for Karma and Playwright's Chromium. Resolved: the script takes the Chrome path as an argument and passes it as `CHROME_BIN` to that one command; it checks `node --version` starts with `v18` and fails with that reason otherwise.
3. AC2 `--rerun` needs a machine-readable list of passing tests. Resolved: run `npm run test:e2e -- --reporter=list,json` with `PLAYWRIGHT_JSON_OUTPUT_NAME` set to a file in the scratch folder, so nothing lands in the clone, and rebuild the sorted list in the baseline file's format (project, file:line, title) from it.
4. The baseline list has 252 lines today, matching the e2e count; no change needed.
5. Test design's and Build's pipeline criteria: exempt, no CI on risc-lab-svelte (Decisions above); the done comments will say so.

## Test design, the card lead, 2026-12-08

### What I did

- Wrote `docs/cards/RISC-6-check.sh`: four acceptance tests, `AC1_card_file_records_baseline_results`, `AC2_e2e_list_committed_beside_card_file`, `AC3_risc_lab_unchanged`, `AC4_reference_gates_in_facts_none_applies`, one per criterion, named by number. Committed on its own as `7f840ce`, before any build.
- Change from the Plan design, finding 3: the re-run list is rebuilt from Playwright's `list` reporter output, not a JSON report. I checked that parser against the Assess e2e log: it reproduces `RISC-6-e2e-baseline.txt` with no difference. One reporter, no extra file.
- Fast run on the real files (worktree, programme facts, scratch clone, person's copy read only): all four PASS; AC3 prints a note that the person's copy has its own uncommitted `angular.json` change.

### Kept behaviour, so the tests pass at once: sensitivity check

The documents already exist (Assess), so the new tests pass before any build. To show each can fail, `docs/cards/RISC-6-sensitivity.sh` breaks throwaway copies in `<programme>/.prime/tmp/RISC-6/sens` one thing at a time and expects the named test to fail. Result: all four pass unbroken; 14 of 14 breakages fail the right test (AC1: unit count, e2e count, commit, typecheck row; AC2: test dropped, per-file count, duplicate, untracked list; AC3: file added and changed in the clone, a file outside `docs/cards/` on the branch; AC4: gates heading, one gate, the card file's "none carried over" line). Build re-runs it on its final commit.

### Exit criteria

- Every criterion has an acceptance test whose name starts with its number: yes, above.
- Tests committed before any build, draft pull request linked: `7f840ce`; draft pull request linked on the card.
- Pipeline shows the new tests failing, or why exempt: exempt. risc-lab-svelte has no CI configuration; the card's proof is the scripts' recorded output. Also, the behaviour is kept, so the tests pass; the sensitivity check stands in for the failing run.

### For Build

1. `sh docs/cards/RISC-6-check.sh --repo <worktree> --facts <programme>/.prime/facts.md --clone <programme>/.prime/tmp/RISC-6/risc-lab --person-copy /Users/sandeep.kumar/Prime/risc-lab --rerun --node-bin <Node 18 bin> --chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --out <programme>/.prime/tmp/RISC-6/rerun`
2. `sh docs/cards/RISC-6-sensitivity.sh <programme>/.prime/tmp/RISC-6/sens <worktree> <programme>/.prime/tmp/RISC-6/risc-lab <programme>/.prime/facts.md`
3. Record both outputs here; the acceptance tests stay unchanged.

## Build, the card lead, 2026-12-08

### What I did

- Roadmap step 2: the fast run found nothing to fix in the card file or the list. No change to the acceptance tests or the documents they check.
- Full re-run on commit `71cfdd5` (`RISC-6-check.sh --rerun`, Node 18.16.1, Chrome Headless 158, scratch clone at `cba2465`): AC1 PASS (unit `TOTAL: 200 SUCCESS`, e2e `252 passed (2.2m)`, build and e2e typecheck exit 0), AC2 PASS (the re-run's 252 passing tests rebuilt from the log: no difference from `RISC-6-e2e-baseline.txt`), AC3 PASS (clone clean after the runs; note: the person's copy has its own uncommitted `angular.json` change), AC4 PASS. Logs: `<programme>/.prime/tmp/RISC-6/rerun/`.
- Sensitivity check (`RISC-6-sensitivity.sh`) on throwaway copies: 14 of 14 breakages fail the right test (Test design section).

### Run on the final commit

This section's own commit is the final one. On it I run both scripts again: `RISC-6-check.sh --rerun` with output in `<programme>/.prime/tmp/RISC-6/final/` and `RISC-6-sensitivity.sh`; the Build done comment gives that commit and the result. A run on an earlier commit does not count.

### Exit criteria

- Pipeline on the latest commit passes, acceptance tests unchanged: no pipeline on risc-lab-svelte (no CI configuration; `gh pr checks 1` reports none). The scripts' run on the final commit stands in. `RISC-6-check.sh` is unchanged since `7f840ce`.
- Pull request ready for review: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/1, marked ready.

Consequence: contained (documents only, no data, security or money, so one verifier)

## Verify, Verify (Tess), 2026-12-09

Blind check: I read the card's description and the person's answered question, `.prime/facts.md`, the README, and the acceptance test script; not the sections above, the builder's comments or the pull request description. No `Note:` line was in my brief.

PR head checked: `d3a8cca` (pull request #1). Reference: fresh clone of risc-lab at `cba2465`, Node 18.20.8, npm 10.9.11, macOS, Chrome headless 158.

Pipeline: risc-lab-svelte has no pipeline (no workflow files, no checks on the pull request). Stand-in for the pipeline: I ran the reference's commands myself in a fresh clone and the acceptance script on the PR head, in my scratch folder. This exit criterion cannot be met for a reason outside the card.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 | `AC1_card_file_records_baseline_results` (RISC-6-check.sh) | my run on `d3a8cca`; my own reference re-run: build pass, unit 200/200, typecheck:e2e pass, e2e 252 passed 0 failed 0 skipped 0 flaky | PASS |
| AC2 | `AC2_e2e_list_committed_beside_card_file` | my run on `d3a8cca`; my own 252 passing titles diffed against `RISC-6-e2e-baseline.txt`: identical, 252 unique | PASS |
| AC3 | `AC3_risc_lab_unchanged` | my run on `d3a8cca`; risc-lab remote has one branch, main at `cba2465`; the person's copy is clean at `cba2465`; the PR changes only `docs/cards/` | PASS |
| AC4 | `AC4_reference_gates_in_facts_none_applies` | my run on `d3a8cca`; facts.md lists runner, typecheck, budgets, lint and coverage gates | PASS |

Red run: none. The acceptance script also passes at `7f840ce` (the commit that added it), because the baseline was recorded in Assess before the tests: a characterisation card records what is, so there is no failing step to show.

Sensitivity check (my own mutants, in scratch copies; `mutants.sh`, `mutants.log`):
- Drop one passing test from the committed list: AC2 FAILS.
- Card file names another baseline commit: AC1 FAILS.
- Card file says 251 e2e instead of 252: AC1 FAILS.
- New local commit in the reference copy: AC3 FAILS.
- Uncommitted edit in the reference clone: AC3 FAILS.
- Uncommitted edit in the person's own reference copy: AC3 passes with a note, by design (it may be the person's own work); the clone check catches an agent's edit, and I saw the person's copy clean.
- Reference gates removed from facts: AC4 FAILS.

Side-by-side: not applicable; the change adds documents only and no behaviour.

Evidence folder: `.prime/tmp/RISC-6/verifier-1/` in the programme folder (logs: `ci.log`, `build.log`, `unit.log`, `typecheck.log`, `e2e.log`, `my-list.txt`, `compare.sh`, `mutants.log`).

Verdict: every criterion holds. Offered for accept.
