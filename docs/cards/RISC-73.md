# RISC-73: RISC-72's file checks pass before and after its merge

## Assess, the card lead (Ripley), 2026-12-31

**Readiness verdict: proceed with review** (`prime:change-readiness`, planned change, two test files; no stored
assessment of this repository was found, so the area opinion is unknown).

### What is wrong

Main's pipeline on RISC-72's merge `f5079ce` (run 52949514489) stopped at "Acceptance checks": 290 tests, 288 pass,
**2 fail**. No later step ran (install, check, build, unit, e2e were all skipped). The card names the first; the second
has the same cause and also keeps main red:

| Test | Why it fails once merged |
|---|---|
| `RISC-72-AC2-record.test.mjs`, "each commit that changes the record changes nothing else" | lists the commits in `main..HEAD`; on main that range is empty, and the test requires at least one |
| `RISC-72-AC4-tests-unchanged.test.mjs`, "the one change to playwright.config.ts adds the spec to the mobile project" | diffs main's tip with HEAD; on main the diff is empty (`0 !== 1`) |

By the same reading, both would fail on any other branch cut from main now, since such a branch adds no commit to the
record and no line to the config. (Read from the code; seen on main only.)

RISC-72's pull request itself was green (run 52941533782, on `e2bed08`): the tests held only while the branch was open.

### Baseline

- Application folder: the repository root (SvelteKit, Node 24). Test command for this card:
  `node --test tests/acceptance/*.test.mjs` (the pipeline's first step; needs no install).
- Before the change, on `f5079ce`: pipeline 288 of 290 pass. On this machine in a full clone, twice: 287 of 290.
  The third local failure is RISC-27's "existing tests are unchanged" (`bad revision 'FETCH_HEAD'`). It passes when run
  alone (3 of 3). Probable cause, not proven: it uses `FETCH_HEAD` while RISC-72 AC2's `git fetch --unshallow` runs
  beside it. The new form should fetch with `--no-write-fetch-head`.
- Unit and e2e tests were not run in Assess: this card changes no file they read. Last counts are in the pipeline on
  `e2bed08`.
- No `timeout` or `gtimeout` on this machine; runs were limited by the command tool (300 s).

### The change collides with the older "no existing test is changed" checks

Measured in a scratch clone: one comment line added to each of the two files, committed, acceptance tests run. **22
checks fail** with "changed or removed", naming those two files: RISC-13, 16, 29, 30, 36, 47, 48, 51, 52, 53, 54, 55, 56,
57, 58, 59, 60, 61, 62, 69, 71 and RISC-72's own AC4. Each compares every test file with main's tip.

So the pull request that repairs these tests cannot be green, however the repair is written: editing or deleting an
existing test file trips them, and editing the 22 checks trips them too. After the merge HEAD is main's tip, the diff is
empty, and they pass. `ci` is a required check on main, with one approving review; administrators are not bound by it
(`enforce_admins` false). RISC-15 met an earlier form of this and a person agreed the edits (RISC-Q43), but its checks
were hash lists that could be updated in the same pull request.

### Change map

- Lands in: `tests/acceptance/RISC-72-AC2-record.test.mjs` and `tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs`.
  No `src/`, no e2e spec, not the record `e2e/fixtures/risc-72-visible-text.json`, no pipeline file.
- What runs them: `.github/workflows/ci.yml`, step "Acceptance checks", on each pull request (GitHub's merge commit) and
  each push to main. A failure stops the job before install, so nothing after it is tested.
- The checkout is shallow (depth 1); the tests fetch the history they need, in parallel with some 20 others.
- History the checks can lean on, read in the full clone: 8 commits change the record (`d0fb630`, `2d6a352`, `6957327`,
  `1857497`, `f3eb967`, `f4df8b9`, `a739b84`, `0851d99`), each the record alone. One commit of RISC-72 changes
  `playwright.config.ts` (`e8fcd1c`), one line. Merges here are merge commits, so these stay reachable from main.
- Side-by-side run: not applicable, no application behaviour changes.
- Other repositories: the reference app was not searched; these files read only this repository.

### Size

One card, one outcome: main's pipeline is green again and RISC-72 can finish. Independent: waits on nothing (RISC-72
waits on it). Negotiable: the form of the check is open. Valuable: main and every later pull request are blocked until
then. Estimable and small: two test files, well inside the budget. Testable: the same checks run before a merge, after it
and with planted faults. No separate card proposed.

### Decisions for Plan

1. The card names one failing test; a second fails for the same reason. Proposed: repair both.
2. The pull request will show the 22 older checks failing, and only those. Proposed: the person agrees these two edits
   (an exception to SA-2) and merges over the red check once the review shows nothing else fails, with main's run after
   the merge as the proof.
3. The criteria.

## Plan, the card lead (Ripley), 2026-12-31

### Proposed criteria (waiting for the person's agreement; not criteria until then)

- AC1 Both failing checks pass on a branch, on main after the merge, and on a later branch.
- AC2 Each still fails when what it guards is broken.
- AC3 Only those two checks change, and main's full pipeline passes after the merge.

How each would be shown:

- AC1: three states built in a scratch clone with a local `origin`: this branch, main after merging it, and a new branch
  from that main with an unrelated commit. Then the real main run.
- AC2: planted faults in scratch copies: a commit that changes the record with another file; the spec taken out of the
  mobile project; a second line in the card's config range (tried with other end points); the record's source changed.
- AC3: the diff against main; the full pipeline steps run separately before the merge, since `ci` stops at the first
  step; main's run after the merge, read in Release.

Reference gates: type checks, bundle and style budgets stay as the pipeline has them; this card changes no code they
measure. Linting and coverage: none in the reference.

### Design

Stop comparing with main's moving tip; read RISC-72's own history, which a merge does not alter.

1. **Record check (AC2 of RISC-72).** List the commits that change the record in all of HEAD's history
   (`git log --full-history --no-merges HEAD -- <record>`) instead of `main..HEAD`. Still at least one, and each changes
   the record alone. The record was created on RISC-72, so on that branch this is the same set. It is stricter
   afterwards: a later card that changes the record with something else fails too, which is RISC-72's rule ("the record
   changes only by a capture in a commit of its own").
2. **Config check (AC4 of RISC-72).** Compare RISC-72's fixed end points, main before it (`64143d8`) and its last commit
   (`e2bed08`), with the same assertions as today: one line removed, one added, the added one being the old line plus the
   spec. A diff between two fixed commits can never fail again, so also assert that the config in the checkout still
   lists the spec in the mobile project's `testMatch`. A later card may change other config lines.
3. **Fetching.** Keep the wait-and-retry on locks. Fetch with `--no-write-fetch-head`, so RISC-27's use of `FETCH_HEAD`
   is not disturbed. The config check needs the same history as the record check, so it gets the same step.
4. The other tests in both files stay as they are.

Tried on main `f5079ce` in the scratch clone: the first read gives the 8 commits, the second the one-line change.

Limit: a squash or rebase of this history would lose the commits. Main takes merge commits and refuses force pushes.

### Roadmap

1. Reproduce the three states in scratch and record the two failures (red: run 52949514489).
2. Repair the record check; planted fault fails.
3. Repair the config check; planted faults fail.
4. Three states pass; only the 22 older checks fail on the pull request.
5. The rest of the pipeline's steps run separately on the last commit; pull request ready.

### Second read

My own, against the criteria, since this brief lists no specialists. Findings, all resolved above: the fixed-range diff
could never fail again (assertion on the current file added); the config check lacked the history it now needs (point 3);
`--full-history` added so that git does not leave out commits on merged side branches.

### Known differences

None in the application: nothing it delivers changes.

### Asked of the person

The criteria; whether the pull request may be merged with exactly the 22 older checks failing (an exception to SA-2,
which keeps existing tests unchanged); and whether one verifier is enough. My proposal: contained, because only two test
files change and no application code, data or pipeline file does.

The alternative for the 22 is to leave the two checks out of the pipeline's command. I do not propose it: the pipeline
would be green because the checks no longer run.

### Checkpoint

Waits on the person's answer. Next: record the answer and the `Consequence:` line here, add the roadmap as tasks on the
card, move to Ready for test design. Scratch clone: `.prime/tmp/RISC-73/probe` (branch `probe-edit` is a throwaway).

### The person's answer (RISC-Q163, sandeep.kumar, 2026-12-31)

All three items were answered with the proposals: AC1 to AC3 as worded above are now the criteria; the pull request may
be merged with exactly the 22 older checks failing, with the remaining tests run separately first; one verifier.

Consequence: contained (only two test files change; no application code, data or pipeline file)

### Second read, in a later turn (my own; the brief lists no specialists)

| Finding | Resolution |
|---|---|
| A parallel check's `fetch --depth=1` could cut the history again between the unshallow and the read, and the read would then see a cut commit as adding every file | After reading, look again whether the clone is shallow; if it is, fetch and read again. Both checks still wait for main's tip first, as today |
| Two checks now fetch the full history at the same time | The existing retry covers it: the second meets a lock, or finds the clone already complete, and the loop ends |
| Where do this card's own tests live? A new file in `tests/acceptance` would add a check, against AC3 | `docs/cards/RISC-73-states.test.mjs`, outside the pipeline: it builds the three states and the faults in scratch clones. The pipeline's own proof is the two repaired checks |

The checkpoint above is closed: the answer is in and the roadmap is on the card.

## Test design, the card lead (Ripley), 2026-12-31

Tests: `docs/cards/RISC-73-states.test.mjs`, committed in `d56bb14` before any repair. Run from the repository root:
`node docs/cards/RISC-73-states.test.mjs <scratch folder>` (about 3 minutes). It makes a scratch origin and depth-1
clones, as the pipeline's checkout is, and never touches the real origin.

| Criterion | Tests |
|---|---|
| AC1 | pull request; main after the merge; later branch, and main after that one |
| AC2 | on the pull request: the record changed with another file. After the merge: the same; another source in the record; the spec out of the mobile project, only in a comment, or in the desktop project; a second config line between the two end points |
| AC3 | the diff against main; the whole acceptance step on main after the merge. Main's real pipeline after the merge is read in Release |

The planted faults are the sensitivity check: each must fail its own check and no other.

Red, before the repair:

- Pipeline on `d56bb14`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52958211902, 288 of 290 pass;
  the two that fail are the two this card repairs.
- State tests on this machine: 1 of 12 passes. The one is the record fault on the pull request, which the old form
  already caught while a branch was open.
- The whole step on scratch main also failed RISC-27's "the existing tests are unchanged, byte for byte" (287 of 290),
  the local failure seen in Assess.

Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/36

## Build, the card lead (Ripley), 2026-12-31

Two commits, one per check, as designed: the record check ("the record check reads the whole history") and the
config check (`8fdc73a`). Main has not moved since the branch started (`f5079ce`), so there was nothing to merge in.

| Criterion | What was run on `8fdc73a` | Result |
|---|---|---|
| AC1 | state tests: pull request, main after the merge, later branch, main after that | pass |
| AC2 | state tests: seven faults (one on the pull request, five on main after the merge, one in the end points) | each fails its own check; after the merge, no other |
| AC3 | the diff; the whole acceptance step on scratch main after the merge | only the two checks change; 290 of 290 pass |
| AC3 | main's real pipeline after the merge | open until the merge: read in Release |

**Pipeline on the pull request: red, as agreed (RISC-Q163, item 2).**
https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52958740058: 268 of 290 pass, 22 fail. All 22 are "no
existing test is changed or removed", in RISC-13, 16, 29, 30, 36, 47, 48, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61,
62, 69, 71 and 72: the list measured in Assess. The two repaired checks pass there.

**The later pipeline steps, which that failure skips**, run separately in the worktree on `8fdc73a` (macOS, Node
24.22.3, after `npm ci`; a stand-in for the pipeline, not a clean container):

| Step | Result |
|---|---|
| `npm run check` | 0 errors, 0 warnings |
| `npm run typecheck:e2e` | pass |
| `npm run build` | pass |
| `node --test tests/build/*.test.mjs` | 2 of 2 |
| `npm run test:unit` | 3062 of 3062, 171 files |
| `npm run test:e2e` | 480, 167, 16, 19 and 15 passed, 206 skipped; the same counts as RISC-72's green pipeline (run 52941533782) |

RISC-27's check, which clashed over `FETCH_HEAD` before, passed in the whole-step run after the repair. That is one run,
so it is consistent with the cause named in Assess and does not prove it.

After this section's commit the state tests and the pipeline run again on the final commit; the done comment on the card
links that run. The later steps are not repeated for it, since only this file differs.

Exit criterion "the pipeline on the latest commit passes" is not met, by the person's agreement above.

## Verify, Verify (Tess), 2026-12-31

Checked main f5079ce and head e9c34da (the head holds main), without reading the change or the builder's account.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 both checks pass on a branch, on main after the merge, on a later branch | "AC2 each commit that changes the record changes nothing else" and "AC4 the one change to playwright.config.ts adds the spec to the mobile project" | Branch: pipeline 52960244546 on e9c34da. Other states: depth-1 clones as CI makes them, from a local origin | Both pass on the branch (pipeline), and locally on main after the merge, a later branch, a later branch with main moved, main after that, a later card adding its own mobile spec (before and after merge), a later recapture in its own commit, and RISC-72's branch before its merge |
| AC2 each still fails when what it guards is broken | the same two | mutants below | Every mutant of what the checks guard is killed by the named check |
| AC3 only those two checks change; main's full pipeline passes after the merge | test blocks compared as text, f5079ce against e9c34da | every step of ci.yml on a depth-1 clone of the merge commit | The other three tests in the two files are identical text. No application file differs. The local run is green; the real run on main can only follow the merge (Release) |

Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52949514489 (main f5079ce, 288 of 290, exactly these two checks failing).
Head run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52960244546 (268 of 290). Its 22 failures are all "no existing test is changed or removed", one in each of 22 files, and each names only the two edited files: the 22 the person allowed. The job stops there, so its later steps were skipped.

Main against head, local: with main's versions of the two files both checks fail in S1 to S3e (this branch, after the merge, later branches) and pass on RISC-72's branch before its merge. With the head's versions both pass in all of these. I stopped the run of the old versions near its end, during the rebuilt-history cases; every state named here had finished.

Stand-in for main's pipeline after the merge (macOS, Node 24.22.3, not the CI runner): acceptance 290 of 290, npm ci, check 0 errors, typecheck:e2e, build, build output 2 of 2, unit 3062 of 3062, e2e 480, 167, 16, 19 and 15 passed with 206 skipped, the same e2e counts as pipeline 52941533782 on RISC-72.

Mutants, record check:
- record and src changed in one commit, on a later branch and merged: killed
- RISC-72's history rebuilt with the record committed together with everything else, on the branch, merged and on a later branch: killed (the same rebuild with the record in its own commit passes)

Mutants, config check:
- RISC-72's last commit swapped with `git replace` for one whose config adds a second spec, adds an extra line, drops another spec, or never adds the spec: killed, 4 of 4 (control with the same tree passes)
- in today's config, the spec dropped, named only in a comment, moved to the other project, or the mobile testMatch commented out: killed, 4 of 4

The three unchanged tests also still fail for a changed record source, a removed record and a removed spec.

Set aside: the config check reads RISC-72's commits by their ids, so in my rebuilt histories it failed for a missing commit, control included. Those runs are not counted for it; the `git replace` runs are.

Outside the criteria: a later card that drops a different spec from the mobile project, or changes another config line, is not noticed by these two checks. They guard RISC-72's own change.
