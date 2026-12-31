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
