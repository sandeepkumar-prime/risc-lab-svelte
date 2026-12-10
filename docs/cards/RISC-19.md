# RISC-19: Formatting functions and basic UI components

Slice 2 of the shared components work (split agreed in RISC-Q14 on RISC-14). Branch `card/RISC-19`, made from main at `6589134`.

## Assess, the card lead, 2026-12-09

The whole old `shared` folder was assessed on RISC-14 (its card file, section Assess, on branch `card/RISC-14`). This section adds only what is particular to this slice.

### What this slice ports

| Old code (risc-lab `cba2465`, `src/app/shared/`) | New home (proposed) |
|---|---|
| 6 pipes in `pipes/pipes.ts`: relative time, money, initials, file size, flag, is-past | plain functions in `src/lib/format.ts` |
| the 13 of `pipes/pipes.spec.ts`'s 18 tests that cover those 6 (the other 5 cover status label and country name, which go with slice 4) | `src/lib/format.spec.ts` (Vitest, Node project) |
| 11 components in `components/ui.components.ts`: page header, stat card, risk score, avatar, pagination, sort header, empty state, error state, skeleton, tabs, modal | `src/lib/components/*.svelte` |
| click-outside and autofocus in `directives/directives.ts` | Svelte actions in `src/lib/actions.ts` |
| the fade and slide-in animations in `animations.ts` | Svelte transitions in `src/lib/transitions.ts` |

Estimated new source: about 375 lines (components about 245, functions about 75, actions, transitions and exports about 55), under the 400-line limit.

### What it depends on

- **RISC-14 (in review): the `Icon` component and the global stylesheet.** 9 of the 11 components draw icons, and all of them are styled only by the global stylesheet's class names. Until RISC-14 is merged, this card's components cannot be built or tested on a branch made from main.
- Nothing else: none of the six functions or eleven components uses the core, auth or service code of RISC-8, RISC-11 or RISC-12.

### What changes in the port, and what must not

- Angular's router links (page header crumbs, stat card) become plain `<a href>`; the stat card's link list and query parameters become one URL.
- Outputs (`pageChange`, `sortChange`, `retry`, `close`, `activeChange`, `pageSizeChange`) become callback props.
- The sort header is an Angular component on a `<th>` (`th[appSort]`); in Svelte it becomes a component that draws the `<th>` itself, with the same `aria-sort` and button.
- Projected content (the page header's badge and actions, the modal's body and footer) becomes Svelte snippets.
- The pagination's `number` pipe becomes en-US number grouping.
- Must not change: the markup and class names (the global stylesheet styles by class), `aria-*` attributes and roles, every default value, the modal closing on Escape and on a backdrop click, and the fade timings (150 ms in, 120 ms out).
- The old e2e specs select only `.stat-card` and `aria-sort` among these components; no global stylesheet rule targets their element names (only `app-icon`'s, which RISC-14 keeps).

### Baseline (before the change)

Main is unchanged since RISC-14's Assess: pipeline [run 48256151258](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48256151258) on `6589134` green (acceptance 17 of 17, build output 1, unit 2 of 2, e2e 3 of 3). Commands: as in RISC-14's card file, plus Playwright's container image for browser tests on this machine (`docs/cards/RISC-14-in-playwright-image.sh` on `card/RISC-14`).

### Change readiness

Verdict: **proceed with review** (new files only; no codebase assessment of the new app, no built head to compare). Card: `.prime/tmp/RISC-19/readiness/changes/Port-six-formatting-functions-and-el-2026-12-09.md` in the programme folder.

### Side-by-side

- Functions: RISC-14's harness (`docs/cards/RISC-14-sbs/`) already recorded the old pipes' output; **241 of its 437 inputs** cover this card's six functions (relative time 61, money 139, initials 11, file size 14, flag 8, is-past 8). Build runs the new `src/lib/format.ts` against them; the target is **0 differences**, including the old oddities the harness already records (`money(-0)` gives `-$0`, `fileSize(-5)` gives `NaN undefined`, `initials("   ")` gives an empty string). The harness needs a small option to compare only the functions a module exports.
- Components: there is no running old app on this machine to render them side by side. Proposed for Plan: component tests that assert the old template's markup, classes, attributes, defaults and events, taken from `ui.components.ts` line by line.

### Is it one slice? (INVEST)

- Independent: **not until RISC-14 is merged** (the icon and stylesheet). The six functions alone could merge now.
- Negotiable: yes. Valuable: yes, every page card needs them. Estimable: yes. Small: about 375 lines, one pull request. Testable: yes.

### Decisions for Plan (each with my proposed default)

1. **Order against RISC-14**: keep this one card, and start its Test design only once RISC-14 is merged to main (default: RISC-14 is already in review, so the wait is short and nothing is built on unmerged code). Or split the six functions off as their own card, which could merge now.
2. **Criteria**: one numbered set, proposed at Plan (functions match the old pipes on all recorded inputs and the 13 ported tests; each component keeps the old markup, defaults and events; existing tests unchanged; pipeline green).
3. **Consequence**: contained (display code in a new app; no data, security, money or other teams' code).

### Decisions I took myself (SA-3)

- The components keep their old element names as wrappers (`<app-stat-card>` and so on), as RISC-14 did for `<app-icon>`: the old page layouts place these elements in grids and flex rows, and dropping them could shift layouts the later page cards must match. The skeleton's old host style (`display: grid; gap: 10px`) moves onto its wrapper.

## Plan, the card lead, 2026-12-09

### Criteria (agreed: all defaults taken in the answer to RISC-Q18, comment 01a25afb on RISC-19)

- AC1 `src/lib/format.ts` exports `relativeTime`, `money`, `initials`, `fileSize`, `flag` and `isPast`, and each gives the old pipe's output for every input RISC-14's side-by-side harness recorded for it (`docs/cards/RISC-14-sbs/golden-ref.json`, 241 inputs), with no difference, the old app's odd cases included.
- AC2 The old app's 13 tests of these six pipes (`src/app/shared/pipes/pipes.spec.ts` at risc-lab `cba2465`) are ported to Vitest with the same inputs and expected results, and pass.
- AC3 The 11 components (page header, stat card, risk score, avatar, pagination, sort header, empty state, error state, skeleton, tabs, modal), exported from `#lib`, take the old components' inputs with the same defaults and draw the old templates' markup: the same elements, class names, attributes (roles and `aria-*` included), inline styles and text, and keep a `class` given by the page that uses them.
- AC4 They behave as before: pagination's page and page size changes and its summary; the sort header's sort change (descending first, then toggling) and its `aria-sort`; the error state's retry; the tabs' active change; the modal closing from its close button, a backdrop click (not a click inside it) and Escape, fading in over 150 ms and out over 120 ms; click-outside firing only for clicks outside the element; autofocus focusing the element once it is on the page; the slide-in transition's timings and offset.
- AC5 The existing tests are unchanged and pass, the new tests pass, and check, e2e type check and build pass, in the pipeline on the card's last commit.

The old app's quality checks: type checking, svelte-check, Vitest and Playwright are in AC5 through the existing pipeline. Bundle budgets (`angular.json`, any one component's styles at most 4 kB): not carried over here, with the first page card, as agreed in RISC-Q6; these components carry almost no styles of their own. Linting and coverage thresholds: none, as in the old app.

### Design

- **Functions.** `src/lib/format.ts`: one exported function per pipe, the old `transform` bodies unchanged apart from the class wrapper, the same parameter defaults (`money(value, currency = 'USD', compact = false)`). Pure, so they run in the Node unit project.
- **Components.** One file each in `src/lib/components/`, written from the old template line by line. Inputs become `$props()` with the old defaults; outputs become callback props (`onpagechange`, `onpagesizechange`, `onsortchange`, `onretry`, `onactivechange`, `onclose`); projected content becomes snippets (`children`, and `badge` for the page header, `footer` for the modal). Each keeps its old element name as a wrapper (`<app-page-header>`, `<app-stat-card>` and so on), as RISC-14 did for `<app-icon>`, so page layouts and the old markup carry over; the skeleton's old host style moves onto its wrapper. Exception: the sort header draws `<th aria-sort=...>` itself, because a component cannot sit on a `<th>` in Svelte. Router links become `href` (the stat card's link list joined with `/`, with its query parameters as a query string). The pagination's `number` pipe becomes `toLocaleString('en-US')`.
- **Classes from the page.** Old pages put classes on the component's own element: 24 `<th appSort class="num | hide-sm | hide-md">` and 11 `<app-skeleton class="pad | mt">`. Every wrapper (and the sort header's `<th>`) takes a `class` prop and keeps it beside its own. The sort header adds `sort-header__icon--idle` to its icon when the column is not sorted (`styles.scss:306` dims it), so `Icon` gains a `class` prop on this card, put on its `<app-icon>` element: RISC-14's tests of `Icon` stay as they are and must still pass.
- **Stat card link.** With `link` null the old `<a>` has no `href`, so none is drawn (not `href=""`). Query parameters are written with `encodeURIComponent`, then `,` `:` `@` `$` restored, as Angular's router does: the dashboard's `{ riskLevel: 'high,critical' }` stays `?riskLevel=high,critical`.
- **Skeleton rows.** The old skeleton builds its rows only when an input is bound, so a bare `<app-skeleton>` drew none; every old use binds `rows`. Decision: the default of 5 applies, which no old page can tell apart.
- **Error state.** Its "Try again" button is drawn even with no `onretry` (the rule editor uses it so).
- **Actions and transitions.** `src/lib/actions.ts`: `clickOutside(node, callback)` listening on `document` for clicks whose target is outside the node, and `autofocus(node)` focusing it in a `setTimeout(..., 0)`, as the old directives do. `src/lib/transitions.ts`: `fade` (in 150 ms ease-out, out 120 ms ease-in) and `slideIn` (24 px from the right, in 200 ms on the old cubic-bezier, out 150 ms ease-in), from the old `animations.ts`. The CSS curves (`ease-out` is `cubic-bezier(0, 0, .58, 1)`, `ease-in` `cubic-bezier(.42, 0, 1, 1)`, and the old `cubic-bezier(.2, .8, .2, 1)`) are not in `svelte/easing`, so a small `cubicBezier(x1, y1, x2, y2)` easing helper gives the exact curves, not an approximation.
- **Proof.**
  - AC1: `src/lib/format.side-by-side.spec.ts` (Node project) reads `golden-ref.json`, fixes the clock at the harness's instant (`vi.setSystemTime`), calls each new function with each recorded input and compares. The golden file stores NaN, undefined and Dates as the tokens `'NaN'`, `'undefined'` and `{ date }`, which the spec decodes; and JSON writes `-0` as `0`, which would hide the old `money(-0)` = `-$0` oddity. So, before the tests, the harness learns to write `-0` as the token `'-0'` and to compare only the functions a module exports (`characterise.mjs`), and `golden-ref.json` is recorded again from the old pipes; its other 436 entries must come out unchanged. The golden file depends on Node's built-in number formatting (ICU): it was made on Node 24.22.1, and the pipeline runs Node 24 from `.nvmrc`. A test, so it runs in the pipeline; the harness's own command remains for people.
  - AC2: `src/lib/format.spec.ts`, the 13 old tests with `new XPipe().transform(...)` swapped for the function, as the old spec's own header asks.
  - AC3 and AC4: one `*.svelte.spec.ts` per component in the browser project, asserting the old template's elements, classes, attributes, defaults and events, written from a byte copy of `ui.components.ts` committed as a fixture (blob `ad4ec5c`, checked by hash as in RISC-14), so a reviewer can compare each test with the old line.

### Roadmap

1. Test design, once RISC-14 is merged: merge main into `card/RISC-19` (no rebase); extend the harness (the `-0` token, exported functions only) and record `golden-ref.json` again; then commit the AC1 to AC4 tests and the fixture, open the draft pull request, and see the tests fail.
2. `format.ts` (AC1, AC2 green).
3. Static components: page header, stat card, risk score, avatar, empty state, error state, skeleton, tabs.
4. Interactive ones: pagination, sort header (with `Icon`'s new `class` prop), modal, with the actions and transitions (AC3, AC4 green).
5. Pipeline on the last commit, sensitivity check, pull request ready.

### Fresh reader

Archie read the design with fresh context (2026-12-09). Six findings, all resolved above:

1. The golden file writes `-0` as `0` and stores NaN, undefined and Dates as tokens, so a spec that replayed it raw would be wrong. Resolved: the harness writes `-0` as a token and gains its "exported functions only" option, both on the roadmap; the spec decodes the tokens.
2. Classes the old pages put on the components' own elements (24 table headers, 11 skeletons, and the sort header's idle icon) would be lost. Resolved: every component takes `class`, and `Icon` gains one.
3. AC3's wording missed attributes such as `href` and `disabled`, and inline styles (avatar colour and size, risk score gauge). Resolved: the proposed AC3 now names attributes and inline styles.
4. The stat card's link must keep commas in query values and draw no `href` when it has no link. Resolved in the design.
5. The old easing curves are not in Svelte's library. Resolved: an exact cubic-bezier helper.
6. Smaller: the skeleton's rows with nothing bound (decided: the default of 5), autofocus by `setTimeout(0)`, the Node version behind the golden file, the error state's button without a retry handler. All written into the design.

### Consequence

Consequence: contained (confirmed in the answer to RISC-Q18). Display code in a new app; no data, security, money or other teams' code. One verifier.

### Answer and exit

- RISC-Q18, all three defaults taken: keep one card; Test design starts only once RISC-14 is merged; criteria AC1 to AC5 as written above; consequence contained.
- RISC-14 is merged to main (merge commit 9ac1056, main pipeline run 48291738521 green), so Test design can start: step 1 of the roadmap merges main into this branch (no rebase).
- Exit: criteria agreed and on the card file, design and roadmap of five steps written, a fresh reader's findings resolved, consequence recorded. Next stage: Ready for test design.

## Test design, the card lead, 2026-12-09

Main merged into the branch first (`f7ef8d5`, no rebase), bringing RISC-14's `Icon` and stylesheet. Then, per the roadmap:

- Harness (`025e552`): `characterise.mjs` writes a `-0` argument as the token `'-0'` and, given a module, runs and compares only the functions it exports. `golden-ref.json` recorded again from the old pipes (risc-lab `cba2465`, Node 24.22.1): exactly one entry changed, the `money(-0)` argument (`0` became `'-0'`, output `-$0` unchanged); the other 436 are byte-identical.
- Tests committed on their own at `b09c242`, before any build. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/5 (linked on the card).

| Criterion | Test | Where it runs |
|---|---|---|
| AC1 | `src/lib/format.side-by-side.spec.ts`: "AC1 the recording holds 241 inputs ...", and one "AC1 <name> gives the old pipe's output for each of its N recorded inputs" per function (6) | "Unit tests", server (Node) project |
| AC2 | `src/lib/format.spec.ts`: the 13 old tests, each named "AC2 <old test name>" | "Unit tests", server project |
| AC3 | `src/lib/components/old-ui.svelte.spec.ts` (fixture hash; the 33 old input defaults read from it), and the "AC3 ..." tests in one `<Component>.svelte.spec.ts` per component (11): elements, classes, attributes, inline styles, text, defaults, a page's `class` kept | "Unit tests", client (Chromium) project |
| AC4 | the "AC4 ..." tests in `Pagination`, `SortHeader`, `ErrorState`, `Tabs` and `Modal` specs; `src/lib/actions.svelte.spec.ts`; `src/lib/transitions.svelte.spec.ts` | "Unit tests", client project |
| AC5 | observed, not a test: the pipeline on the last commit (check, e2e type check, build, unit, e2e), and `git diff main -- e2e src/routes src/lib/core src/testing src/lib/components/Icon.svelte.spec.ts tests/acceptance/*.mjs tests/build` empty | the pipeline, the diff |

The interface the tests fix (from the Plan's design): components exported from `#lib` as `PageHeader`, `StatCard`, `RiskScore`, `Avatar`, `Pagination`, `SortHeader`, `EmptyState`, `ErrorState`, `Skeleton`, `Tabs`, `Modal`, each with the old input names as props plus `class`; callbacks `onpagechange`, `onpagesizechange`, `onsortchange`, `onretry`, `onactivechange`, `onclose`; snippets `children`, `badge` (page header), `footer` (modal); the sort header's old `appSort` input is the prop `key`. `src/lib/format.ts` exports the six functions; `src/lib/actions.ts` `clickOutside(node, callback)` and `autofocus(node)`, each returning `{ destroy }`; `src/lib/transitions.ts` `fade` and `slideIn` as Svelte transition functions that read `options.direction` (`in` or `out`).

Decisions I took (SA-3):

- Text is compared with whitespace collapsed (the old app compiled with `preserveWhitespaces` off); the pagination summary is compared exactly.
- Inline styles are compared as the browser stores them (`cssValue` in `src/test-helpers/ui.ts`), so `28 * 0.4` gives `11.2px` either way; Svelte's own `svelte-<hash>` scoping classes are ignored, since no stylesheet rule can name them.
- The stat card's query string follows Angular's `encodeUriQuery`, which keeps `;` as well as `@ : $ ,` (the Plan named four of the five); the test includes all five.
- The modal's fade is measured on the running Web Animations (duration, first and last opacity), not on the code; the transition functions' curves are compared with an independent cubic-bezier within 0.001.
- Before committing, the tests were dry-run against a draft build to make sure each one tests what it says and is not flaky (72 client and 20 server tests passed). The draft was held back from the test commit and comes in at Build, roadmap steps 2 to 4.

### Red run

Locally on `b09c242` (draft build held back): server project, `format.spec.ts` and `format.side-by-side.spec.ts` fail (no `./format`), the root layout test passes; client project (in Playwright's image), 13 of 16 files fail (no exports in `#lib`, no `./actions`, no `./transitions`), the 3 others (RISC-14's `Icon`, the home page, the new fixture check) pass, 9 tests; `npm run check` fails with 15 errors, all missing exports or modules.

Pipeline on `b09c242`, [run 48315139347](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48315139347): **failed, as it should**. Acceptance checks pass (none are new); "Check" fails, because the new test files import components and modules that do not exist yet.

Gap (as on RISC-14): the pipeline is one job that stops at its first failing step, so "Unit tests" was skipped and the AC1 to AC4 tests were not seen failing in the pipeline itself; they were seen failing locally on the same commit (above). Build closes the gap with the sensitivity check below, run in the pipeline's own commands.

### Sensitivity check Build must run

Every new test is of new behaviour, so the red run is the first proof. Once Build is green, plant each fault on a scratch copy; the named test must fail:

1. `format.ts`: drop `isNaN(value)` from `money` -> "AC1 money ..." and "AC2 renders a dash for missing values".
2. `StatCard`: stop restoring `,` in the query -> "AC3 the link takes its query parameters ...".
3. `SortHeader`: ask for ascending first -> "AC4 a click asks for descending first, then toggles".
4. `Modal`: drop the dialog's `stopPropagation` -> "AC4 a click on the backdrop asks to close; a click inside the dialog does not".
5. `transitions.ts`: fade out over 150 ms -> "AC4 fades out over 120 ms, ease-in" and the modal's "AC4 fades in over 150 ms ... out over 120 ms".
6. `Skeleton`: remove its grid style -> "AC3 its element is a grid with a 10px gap".
7. `actions.ts`: drop the `contains` check -> "AC4 fires for a click outside the element, not for one on it or inside it".

## Build, the card lead, 2026-12-09

Built in the roadmap's steps, each its own commit: `f03ef1f` the six functions (step 2), `a64c80b` the eight static components (step 3), `b04b271` pagination, sort header, modal, `actions.ts`, `transitions.ts` and `Icon`'s new `class` prop (step 4). About 440 non-blank, non-comment lines of source, a little over the Assess estimate of 375 (the Svelte markup is written one attribute a line).

- Acceptance tests unchanged: `git diff b09c242 HEAD -- '*.spec.ts' src/test-helpers tests e2e` is empty.
- Existing tests unchanged (AC5): `git diff origin/main HEAD -- e2e src/routes src/lib/core src/testing src/lib/components/Icon.svelte.spec.ts 'tests/acceptance/*.mjs' tests/build` is empty; RISC-14's `Icon` tests pass with the new `class` prop.
- Pipeline on `b04b271`, [run 48315453417](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48315453417): **passed**. Acceptance checks, check, e2e type check, build, build output, unit tests 40 files and 459 tests (all 17 RISC-19 spec files among them), e2e 15. This card-file commit changes no code; the run on it is linked in the Build done comment.
- Choices (SA-3): the modal uses `in:fade out:fade`, because Svelte passes a transition its direction only then (with `transition:` both ways get `both`); the dialog has no `tabindex`, so it keeps exactly the old attributes; `cubicBezier` is exported for later cards (toasts use `slideIn`).

### Sensitivity check

Run on a scratch copy of `b04b271` (`git archive`), host Node for the server project, Playwright's image for the client project; script `sens.sh` in the lead's scratch folder. Each fault planted alone, then restored:

| Fault | Failed, as it should |
|---|---|
| 1. `money` without `isNaN` | "AC2 renders a dash for missing values", "AC1 money gives the old pipe's output ..." |
| 2. `StatCard` keeps `%2C` | "AC3 the link takes its query parameters, encoded as the old router encoded them" |
| 3. `SortHeader` asks ascending first | "AC4 a click asks for descending first, then toggles" |
| 4. `Modal` without `stopPropagation` | "AC4 a click on the backdrop asks to close; ...", and "AC4 the close button asks to close, once" |
| 5. fade out over 150 ms | "AC4 fades out over 120 ms, ease-in"; the modal's "AC4 fades in over 150 ms when opened and out over 120 ms when closed" |
| 6. `Skeleton` without its grid | "AC3 its element is a grid with a 10px gap" |
| 7. `clickOutside` without `contains` | "AC4 fires for a click outside the element, not for one on it or inside it" |

All seven caught. This closes the Test design gap: each AC1 to AC4 area was seen failing in the pipeline's own commands.

Exit: pipeline green on the latest code commit with the acceptance tests unchanged; pull request #5 marked ready for review. Next stage: Ready for review.

## Build again after the blind review, the card lead, 2026-12-09

The blind review of `0b24978` found one gap: "AC4 a click asks for descending first, then toggles" has no case where another column is sorted descending, so dropping the `active &&` guard in `SortHeader.svelte`'s `toggle()` passed every test. The code was right (it matches the old `toggle()` at risc-lab `cba2465`); the test was too weak.

- Fix: a new test beside it, "AC4 a click on a column while another is sorted descending asks for descending" (state `{sort:'date',dir:'desc'}` must ask `{sort:'amount',dir:'desc'}`). The existing acceptance tests are unchanged (SA-2: new tests are added beside them); the agreed criteria are unchanged, the test only holds AC4 more tightly.
- Sensitivity: the reviewer's fault (`dir: state.dir === 'desc' ? ...`, guard dropped) planted alone and restored: the new test fails, the other six pass. Without it, 7 of 7 pass.
- Pipeline on the fix commit: linked in the Build done comment.

## Verify, Verify (Tess), 2026-12-10

Verdict: **send back to Ready to build.** Every criterion holds on the pull request's head `3f1d9f1`, but the pull request no longer merges: `main` took RISC-12 (#6) on 2026-12-10 and both add lines to `src/lib/index.ts`, so GitHub reports #5 as CONFLICTING. The fix is a new last commit, which needs its own pipeline run and a fresh Verify; offering "accept and merge" on a pull request that cannot merge would ask the person for something they cannot do.

Checked blind: criteria from the card and the answer to RISC-Q18; how to build from the README, `package.json`, `vite.config.ts` and `.github/workflows/ci.yml`. Not read: the change's source, this file's other sections, the builder's comments, commit bodies, the pull request description. The brief carried no `Note:` line. My scripts and outputs: programme folder `.prime/tmp/RISC-19-tess/work/`.

| Criterion | Evidence | Result |
|---|---|---|
| AC1 | Own harness (`work/ac1.mjs`): the six old pipes copied from risc-lab `cba2465` against `src/lib/format.ts` at a frozen clock, over the 241 inputs of RISC-14's `golden-ref.json` as it is on `main`, plus 57 inputs of my own (edges: exactly now, ±59,999 ms, -0, ±Infinity, JPY, INR, compact, 1024^4 and up, `ß`, `A1`). Also under TZ Pacific/Kiritimati and America/St_Johns with locale ar_EG. Pipeline: `AC1 ...` side-by-side tests green in run 48325687991 | 298 of 298 the same in each run; holds |
| AC2 | `src/lib/format.spec.ts` set beside the old `pipes.spec.ts`: 13 tests (money 5, relativeTime 4, initials, flag, fileSize, isPast), same inputs and expected strings; green in the pipeline | holds |
| AC3 | Own reference port of the old templates (`head/src/tess/probe.svelte.spec.ts`, in my clone only, not pushed): 51 renders of the 11 components through `#lib`, defaults and given props, with a page `class`, canonical markup compared (elements, classes, attributes incl. role/aria, inline styles, text, icons); skeleton host grid with 10px gap | 51 of 51 the same; holds |
| AC4 | Same probe: pagination page and size events (numbers) and disabled edges; sort header from idle, desc, asc and another column; retry; tabs; modal close button, backdrop, a click inside (no close), Escape open and closed, Enter ignored, fade 150 ms in and 120 ms out in the browser; click-outside incl. on the element itself and after destroy; autofocus; fade and slide-in durations, curves at 0.25/0.5/0.75 against independent cubic-beziers, 24px offset | holds |
| AC5 | Run [48325687991](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48325687991) on `3f1d9f1`: acceptance checks, check (0 errors), e2e type check, build, build output, 460 unit tests, 15 e2e, all green. No existing test file modified (`git diff --name-status 9ac1056 3f1d9f1`: only additions besides `Icon.svelte`, `index.ts` and RISC-14's harness and golden file) | holds on `3f1d9f1` |

Sensitivity check (own mutants in my clone, restored after each; `work/mutants.txt`): undoing the change fails 15 test files; 18 targeted mutants (relative time and file size thresholds, money fraction digits, initials, sort direction, modal backdrop and Escape, click-outside, autofocus, fade in and out durations, slide offset, avatar font size, pagination end and sizes, tabs aria-selected, risk score font size, stat card default tone, retry) are all killed but one:
- **Survived:** `isPast` with `<` loosened to `<=` (a date exactly equal to now). The code is right (my harness checks that input), but no test of the card's sees it; RISC-14's recorded inputs have no "exactly now". A gap, not a failure of AC1 as written. The builder may add the case.
- One mutant hit a comment (equivalent); rerun on the code lines it killed.

Side-by-side note: `golden-ref.json` changed in this pull request (one entry, `money(-0)`). I compared against `main`'s copy and my own `-0` input, so the result does not rest on the changed file.

Finding for the builder (the reason for the send-back):
1. `src/lib/index.ts` conflicts with `main` (RISC-12 exports `ToastContainer` and `ConfirmDialog`). Merge `main` into `card/RISC-19`, keep both sets of exports, and let the pipeline run on the merge commit.

Unusual, for the builder to weigh while merging: `main` now also has `src/lib/shared/transitions.ts` (`cubicBezier`, `fadeIn`/`fadeOut`, `slideIn`/`slideOut`) and `src/lib/shared/actions/autofocus.ts` from RISC-12, beside this card's `src/lib/transitions.ts` (`cubicBezier`, `fade`, `slideIn`) and `src/lib/actions.ts` (`autofocus`). After the merge there are two `slideIn` and two `autofocus` with different signatures.

## Build again after Verify's send-back, the card lead, 2026-12-10

Verify sent the card back because pull request #5 conflicted with `main` after RISC-12 (#6) merged. The operator's note: merge `main` into `card/RISC-19` (no rebase), resolve `src/lib/index.ts`, and keep one copy of `autofocus`, `slideIn` and `cubicBezier`, using RISC-12's versions unless they change behaviour.

What I did, in one merge commit (no rebase, no rewritten commit):
- `src/lib/index.ts`: both sets of exports kept (this card's 11 components, functions, actions and transitions; RISC-12's `ToastContainer` and `ConfirmDialog`).
- `cubicBezier`: one copy, RISC-12's in `src/lib/shared/transitions.ts` (the same curve, solved the same way). `src/lib/transitions.ts` re-exports it.
- `autofocus`: one copy, RISC-12's in `src/lib/shared/actions/autofocus.ts`. It is exactly the old directive (focus in a `setTimeout(0)`). This card's copy also cancelled the timer on destroy; the old app did not, so dropping it moves closer to the old behaviour. `src/lib/actions.ts` re-exports it.
- `slideIn`: one copy, in RISC-12's file. RISC-12's version alone ignores Svelte's direction argument, so `out:slideIn` would slide out over 200 ms on the in-curve: this card's AC4 test "slides out ... over 150 ms, ease-in" would fail. That is a change of behaviour, so the one copy takes the direction: with none (as RISC-12 calls it) it is the in-transition, unchanged; with `out` it is 150 ms ease-in. RISC-12's `slideOut` now calls it.
- `fade`: not a duplicate name, but its timings were; it now returns RISC-12's `fadeIn` or `fadeOut` by direction.
- No test changed (SA-2). One test added beside the others, `src/lib/format.edges.spec.ts`, for the edge Verify found uncovered: `isPast` of a date exactly equal to now is false, as the old pipe's strict `<` gives.

Checks on the merge, locally: acceptance file checks, check (0 errors), e2e type check, build, build output, unit 45 files and 879 tests, all pass. Sensitivity: `isPast` with `<=` fails the new test; the shared `slideIn` out duration set to 160 ms fails this card's slide-out test and two of RISC-12's tests, so both cards' tests guard the one copy. Pipeline run on the pushed commit: see the Build done comment.
