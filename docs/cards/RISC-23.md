# RISC-23 Modal: ignore Escape while a modifier key is held, as the old app does

Follow-up to RISC-19 (AC4, the modal's Escape). Branch `card/RISC-23`, from `main` at `d7796f0`.

## Assess, the card lead, 2026-12-10

### What differs
- Old: `app-modal` (risc-lab `cba2465`, `src/app/shared/components/ui.components.ts:383`) listens with `@HostListener('document:keydown.escape')`. Angular 15.2.10's key plugin (`@angular/platform-browser`, `KeyEventsPlugin.matchEventFullKeyCode`) builds the pressed key's full name with every held modifier among alt, control, meta and shift (`shift.escape`, `control.escape`...), so a listener for plain `escape` does **not** fire when any modifier is held. It also maps the key value `Esc` (and `\x1B`) to `Escape` and compares case-insensitively.
- New: `src/lib/components/Modal.svelte` closes on `event.key === 'Escape'` whatever modifiers are held, and does not close on `Esc`.
- So Shift+Escape, Ctrl+Escape, Alt+Escape and Meta+Escape close the new modal but not the old one.

### Change map
- `src/lib/components/Modal.svelte`: the `onkeydown` handler (one function).
- `src/lib/components/Modal.svelte.spec.ts`: RISC-19's tests stay unchanged (SA-2); new tests go in a new spec file beside it.
- No other component listens for Escape (`grep` over `src`); the confirm dialog of RISC-12 does not use its own key handler.
- Tests: `npm run test:unit` (Vitest, browser mode), `npm run check`, `npm run build`, `npm run test:e2e`; the pipeline `ci` runs them all. Facts: `.prime/facts.md` of the programme.

### Baseline (before the change)
Pipeline on `main` `d7796f0`: run [48523866872](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48523866872) green: 45 unit test files, 879 tests passed; 15 e2e passed.

### Slice
One slice: a few lines in one component and one new test file, provable alone, leaves `main` working. No split.

### Decisions a person will need (asked in Plan)
- The criteria (proposed below in the Plan question).
- Whether `Esc` (the old key value some browsers sent) also counts as Escape, as in the old app. Default: yes, it costs one comparison and matches the old app exactly.
- Consequence: contained (one UI component, no data, security or money).

## Plan, the card lead, 2026-12-10

### Criteria (a person's, RISC-Q33, answered by rajat.manik, all defaults; copied to the card's description)
- AC1. With the modal open, Escape pressed while Alt, Ctrl, Meta or Shift is held does not close it, as the old app-modal (Angular 15 key matching) did not.
- AC2. Escape with no modifier held still closes the open modal and does nothing while it is closed; the key value Esc counts as Escape, as in the old app.
- AC3. The existing tests are unchanged and pass, the new tests pass, and check, e2e type check and build pass, in the pipeline on the card's last commit.

Consequence: contained (one UI component; no data, security, money or other teams' code)

Reference gates: `.prime/facts.md` lists none yet ("TO BE WRITTEN BY ASSESS"); AC3 carries the new app's own gates (`npm run check`, `npm run typecheck:e2e`, `npm run build`, the `ci` workflow in `.github/workflows/ci.yml`).

### Design
Mirror the old match exactly in `Modal.svelte`'s `onkeydown`. Angular 15.2.10 (`@angular/platform-browser`, `fesm2020/platform-browser.mjs`, `KeyEventsPlugin.matchEventFullKeyCode`, lines 884-911, read from the published 15.2.10 package) does:
1. `keycode = _keyMap[event.key] || event.key`, where `_keyMap` maps `'Esc'` and `'\x1B'` to `'Escape'` (case-sensitive lookup);
2. returns false when the key is empty or missing;
3. lowercases it;
4. prefixes `alt.`, `control.`, `meta.`, `shift.` for each of `altKey`, `ctrlKey`, `metaKey`, `shiftKey` held;
5. fires only when the result equals `escape`.
So the new handler closes when `open` and no one of the four modifiers is held and the mapped, lowercased key is `escape`. A small function `isPlainEscape(event)` in the component's `<script module>` holds it (a comment there notes that `ESCAPE` or `escape` as key values would also match, as in the old app; browsers do not send them); no new file, no export (nothing else listens for Escape). Other modifier states (CapsLock, AltGraph) do not count, as in the old app.

### Roadmap
1. Test design: a new spec `src/lib/components/Modal.escape.svelte.spec.ts` (client project, Vitest browser mode), the existing `Modal.svelte.spec.ts` untouched (SA-2). Tests named by criterion:
   - `AC1` one test per modifier (`altKey`, `ctrlKey`, `metaKey`, `shiftKey`), all four together, and `Esc` with Shift: with the modal open, the keydown on `document.body` does not call `onclose`; each test then sends a plain `Escape` and expects exactly one call, so it proves the listener was live.
   - `AC2` plain `Escape` calls `onclose` once while open; no call while closed (then reopened, a plain Escape calls it once); key `Esc` calls `onclose` while open; key `\x1B` calls it too (part of the same old key map); `Enter` does not close it (guards against a too-loose handler).
   - One render per test, so no earlier modal listens on the document.
   - AC3 is proved by the pipeline, not a unit test.
   Commit, push, open the draft pull request, link it; the pipeline on that commit must show the AC1 tests and the `Esc` tests failing (plain-Escape tests pass already: they guard against a regression).
2. Build: change `onkeydown` in `Modal.svelte` to the design above. About ten lines.
3. Run locally `npm run test:unit`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:e2e`; push; the `ci` pipeline green on the last commit with the acceptance tests unchanged.
4. Sensitivity check (`prime-sensitivity`): revert the handler change and see the AC1 and AC2 `Esc` tests fail.
5. Pull request ready for review; card to Ready for review.

### Decisions taken
- Match Angular's lookup exactly (case-sensitive `Esc` map, then lowercase), not a looser rule: the criteria ask for the old behaviour, and the exact rule is no longer than a loose one.
- `\x1B` counted too: the same old key map as `Esc`, which AC2's "as in the old app" covers; one extra test.
- New spec file beside the old one, per SA-2.

### Fresh reader (Archie, 2026-12-10) and how each finding was resolved
1. Should fix: "not called" tests would pass with a dead listener. Resolved: each ends with a plain Escape and expects one call; the closed case reopens first.
2. Should fix: no test combines the key map with modifiers, nor guards a too-loose handler. Resolved: added `Esc`+Shift (AC1) and `Enter` (AC2).
3. Note: lowercasing also matches `ESCAPE`. Resolved: comment in `isPlainEscape`; no test (browsers never send it).
4. Note: "module-level" wording. Resolved: the function goes in `<script module>`.
5. Note: shared spy across renders. Resolved: one render per test.
6. Note: AltGr sets Ctrl and Alt, so AltGr+Escape does not close, as in the old app. No change.
Archie confirmed the Angular 15.2.10 rule as quoted, the old fixture (`tests/acceptance/fixtures/risc-lab-ui.components.ts:383-386`), and that no existing test or e2e spec is affected.

## Test design, the card lead, 2026-12-10
- Spec: `src/lib/components/Modal.escape.svelte.spec.ts` (client project), 11 tests named by criterion; `Modal.svelte.spec.ts` untouched (SA-2). AC3 is proved by the pipeline.
- Local run on the unchanged modal (`npx vitest --run --project client src/lib/components/Modal.escape.svelte.spec.ts`): 7 fail (the five AC1 modifier tests, AC2 `Esc`, AC2 `\x1B`), 4 pass. The four that pass are guards that hold today: plain Escape closes once, nothing while closed, `Esc`+Shift does not close, Enter does not close.
- Written by the card lead, not Tess: the tests follow the design the fresh reader checked, and the card is small.
- Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/8 (linked on the card).
- Red run on the tests' commit: [48532353303](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48532353303), Unit tests: 7 failed (the same seven as locally), 883 passed (890); e2e skipped after the unit failure.

## Build, the card lead, 2026-12-10
- Change: `src/lib/components/Modal.svelte`, `isPlainEscape` in `<script module>` (the old key map `Esc`/`\x1B` to `Escape`, lowercased, no Alt, Ctrl, Meta or Shift held); `onkeydown` closes when `open && isPlainEscape(event)`. 16 lines; acceptance tests unchanged since commit "test(RISC-23)".
- Local, on the fix: component specs 14 files, 76 passed; `npm run check` 0 errors 0 warnings; `npm run typecheck:e2e` passes; `npm run build` done.
- Pipeline on the fix commit `5712196`: [48533347470](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48533347470) green: check, e2e type check, build, unit 46 files and 890 passed (890), e2e 15 passed. Before the change, main had 879 unit and 15 e2e (Assess): the 11 new tests make 890, none dropped.
- Sensitivity (`prime-sensitivity`, scratch copy): removing the line `if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;` makes `AC1 Escape with shiftKey held does not close the open modal` fail: KILLED (baseline green). Without the key map, the AC2 `Esc` and `\x1B` tests fail, shown by the red run 48532353303. Rerun: `prime-sensitivity --repo <worktree> --scratch <programme>/.prime/tmp/RISC-23/sens --file src/lib/components/Modal.svelte --search '		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;' --replace '' --test 'ln -s <worktree>/node_modules node_modules && npx vitest --run --project client src/lib/components/Modal.escape.svelte.spec.ts' --test-name 'AC1 Escape with shiftKey held does not close the open modal'`.
- Every acceptance test runs in the pipeline; none runs only outside it.

## Verify, from Tess (source-blind)

Briefed only from the card's criteria (RISC-Q33, accepted defaults), `.prime/facts.md`, the README, build files and the pipeline. I did not read the change, this file's other sections, the builder's comments, commit bodies or the pull request description. The brief carried no `Note:` line.

Pipeline on the pull request's head `1349771` (PR #8): run [48533801531](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48533801531), success; every step green (acceptance checks, check, e2e type check, build, build output, unit 890/890 in 46 files, e2e 15). Red run on the tests-first commit `9e30f07`: [48532353303](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48532353303), 7 of 11 tests in `Modal.escape.svelte.spec.ts` failing (the five AC1 modifier tests and the AC2 `Esc` and `\x1B` tests).

| Criterion | Tests | Run | Result |
|---|---|---|---|
| AC1 modifier held: modal stays open | `AC1 Escape with altKey / ctrlKey / metaKey / shiftKey held ...`, `AC1 ... all held ...`, `AC1 Esc with Shift held ...` | 48533801531 on 1349771 | pass (red at 9e30f07) |
| AC2 plain Escape closes, nothing while closed, Esc counts | `AC2 the key value Esc counts ...`, `AC2 the key value \x1B counts ...`, `AC2 Escape and Esc do nothing while the modal is closed`, existing `AC4 Escape asks to close while open, and not while closed` | 48533801531 on 1349771 | pass |
| AC3 existing tests unchanged and green; check, e2e type check, build | the whole pipeline; `git diff --name-status main...1349771` adds one spec and changes only `Modal.svelte` (and this file): no existing test touched | 48533801531 on 1349771 | pass |

**Side-by-side.** Old = the reference app (risc-lab `cba2465`, Angular 15.2.10) built and served from a fresh clone, driven with Playwright on its real `app-modal` (alert AL-00051, "Close as false positive"). New = `Modal` from fresh clones of main `d7796f0` and head `1349771`, rendered in Vitest browser mode (Chromium); the modal is not yet on any SvelteKit route. Inputs: 200 synthetic events (12 key values: `Escape`, `Esc`, `\x1B`, `escape`, `ESCAPE`, `esc`, `Esc `, empty, `Enter`, `Unidentified`, `Shift`, `Alt`, each with all 16 Alt/Ctrl/Meta/Shift combinations; plus CapsLock, AltGraph, NumLock, repeat, isComposing, code-only, keyup, keypress) and 16 trusted Playwright key presses (Escape with each modifier combination). Result: head agrees with old on 216 of 216; main differed on 34 (the 30 modifier cases and `Esc`, `\x1B`, `escape`, `ESCAPE`), all removed by the change, in the direction AC1 and AC2 ask. With the modal closed, neither main nor head ever asks to close (200 of 200). Environment axis not run: the change matches key values, which do not depend on locale, charset or time zone.

**Sensitivity.** My own reference handler (old Angular matching, written from the reference) in place of `Modal.svelte`, then single-fault mutants of it, against head's Modal specs (19 tests):

| Mutant | Verdict | Test that fails |
|---|---|---|
| undo the change (main's `Modal.svelte`) | KILLED | 7: AC1 x5, AC2 Esc, AC2 \x1B |
| drop the Alt / Ctrl / Meta / Shift check (one each) | KILLED x4 | the matching AC1 test |
| close only when all four are held | KILLED | AC1 x5 |
| drop `Esc` / drop `\x1B` | KILLED x2 | AC2 Esc / AC2 \x1B |
| drop the open check | KILLED | AC2 closed, AC4 closed |
| match `Escape` case-sensitively (old lowercases) | SURVIVED | none |
| reference handler unmutated | passes 19/19 | |

Survivor: no test guards that `escape` and `ESCAPE` key values close the modal, as they did in the old app and do on head. Browsers send `Escape`, so users cannot reach it and no criterion names it; recorded here, not a send-back.

Verdict: every criterion holds; offered for acceptance. Scripts and output: `.prime/tmp/RISC-23/tess/` in the programme folder.
