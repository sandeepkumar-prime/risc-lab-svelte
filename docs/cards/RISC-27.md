# RISC-27: Charts, port the old app's chart components

Slice 3 of the shared components work (split agreed in RISC-Q14 on RISC-14; card created after risk RISC-20). Branch `card/RISC-27`, made from main at `19bd306`.

## Assess, the card lead, 2026-12-14

The whole old `shared` folder was assessed on RISC-14 (`docs/cards/RISC-14.md`, section Assess). This section adds what is particular to the charts.

### What this slice ports

| Old code (risc-lab `cba2465`) | New home (proposed) |
|---|---|
| `src/app/shared/components/charts.components.ts` (211 lines): `LineChartComponent`, `BarChartComponent`, `DonutChartComponent`, `BarListComponent`, the `Datum` and `Series` types, `CHART_COLORS` and `niceMax` | `src/lib/components/LineChart.svelte`, `BarChart.svelte`, `DonutChart.svelte`, `BarList.svelte`; types, colours and `niceMax` in `src/lib/charts.ts`; exports in `src/lib/index.ts` |
| the `statusLabel` pipe (`pipes/pipes.ts` lines 42 to 53), which the donut legend and the bar list use on every label | `statusLabel` in `src/lib/format.ts` (see the dependency below) |

Estimated new source: about 260 lines (components about 200, `charts.ts` about 30, `statusLabel` about 15, exports), under the 400-line limit.

### Change map

- **Entry points.** None yet: no page draws a chart on main. Later page cards use them: the dashboard (line chart `alertTrend` with unit "alerts"; donut `riskDistribution` with four risk colours and caption "customers"; bar lists `alertsByScenario` and `casesByStatus`) and the customer detail page (bar chart of monthly inflow and outflow, money; bar list `channelMix`, money). Old files: `features/dashboard/dashboard.component.html` lines 31 to 47, `features/customers/customer-detail.component.html` lines 28 and 33.
- **What runs it.** The SvelteKit app, built static (`npm run build`); nothing scheduled. A component's only input is its props and its only output is the SVG and HTML it draws; the line chart also reacts to mouse movement (a cursor, a dot and a tooltip) and clears it on mouse leave. A failure shows as a wrong or missing drawing; there is no file or state to keep or lose.
- **Styling.** Every class the old charts use (`.chart*`, `.donut*`, `.bar-list*`) is already in `src/app.css` from RISC-14 (stylesheet lines 403 to 429 of the old app). The charts draw no icons.
- **What depends on another card.** The donut legend and the bar list pass each label through the old `statusLabel` pipe (kind "plain"): `low` becomes `Low`, `pending_review` becomes `Pending review`, `kyc` becomes `KYC`. That function is in RISC-28's scope (badge, status label, country name; in Ready, not started). Its tables (`ALERT_STATUS_LABEL`, `CASE_STATUS_LABEL`, `SAR_STATUS_LABEL`, `ROLE_LABEL`, `SCENARIO_LABEL`) are already on main in `src/lib/core/utils/workflow.ts` (RISC-8). The old dashboard e2e spec reads those rewritten labels ("Low", "Pending review").
- **Test commands.** As on RISC-14 and RISC-19: `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:unit` (Vitest, a Node project and a Chromium browser project), `npm run test:e2e`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`, job `ci`. Browser tests on this machine run in Playwright's image (`docs/cards/RISC-14-in-playwright-image.sh`).
- **Tests the old app has for these parts.** None: no unit spec of the charts, and no e2e spec selects a chart. The dashboard e2e spec checks the donut's total and legend ("140", "Low 99" and so on) and the bar list's case-pipeline labels and counts; those specs come in with the dashboard page card.

### Baseline (before the change)

- Pipeline on main at `19bd306`, [run 49244019776](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49244019776): green. Acceptance 45 of 45, build output 2 of 2, unit 970 of 970 (56 files), e2e 33 of 33, check 0 errors and 0 warnings.
- On this machine (Node 24.22.1), in the card's worktree: `npm ci`, `npm run check` (0 errors, 0 warnings, 425 files) and acceptance 45 of 45 pass.

### The reference's gates

Written to `.prime/facts.md` (it still read "to be written"): Karma and Jasmine on `src/**/*.spec.ts`, Playwright on `e2e/*.spec.ts`, TypeScript strict with Angular strict templates, no linter, coverage with no thresholds.

### Change readiness

Verdict: **proceed with review** (new files only; no codebase assessment of the new app, the head is not built yet). Card: `.prime/tmp/RISC-27/readiness/changes/Port-four-chart-components-line-bar-2026-12-14.md` in the programme folder.

### Side-by-side

The charts are pure drawing code, so the side-by-side runs the old classes themselves, not a copy of their logic: `docs/cards/RISC-27-sbs/build-ref.mjs` transpiles the reference's `charts.components.ts` and `pipes.ts` with Angular's decorators stubbed, and `characterise-ref.mjs` gives each component fixed inputs (`scenarios.mjs`), runs its `ngOnChanges`, and records what its template would write, attribute by attribute, as strings (the way Angular writes a bound number): view box, heights, grid lines, paths, tick and label positions and text, bar rectangles and their titles, donut dash arrays and offsets, legend text, bar widths, and the line chart's hover state at six mouse positions. Output: `golden-ref.json`, **35 input sets** (line 11, bar 9, donut 7, bar list 8), 0 that throw.

Build renders each new component with the same inputs, reads the same values back from its DOM, and compares; the target is 0 differences. The old oddities the record holds, which the port must keep:

- An empty line chart draws ticks 0, 1, 1 and empty paths; a one-point chart puts its point at the left edge.
- A negative value draws below the axis (line y 384; bar list width `-50%`).
- A bar series shorter than the labels draws zero-height bars titled `... : undefined`.
- A donut with a zero total draws every segment `0 100`, offset 25.
- Tick labels round half values (max 5 gives ticks 0, 3, 5).
- Floating-point strings are kept to the last digit (`70.66666666666667`), so the new code must compute in the same order as the old.

Proposed proof for Plan: one component test per chart that renders every input set and compares with `golden-ref.json`; plus `statusLabel` against the 184 inputs RISC-14's harness already recorded for it (`docs/cards/RISC-14-sbs/golden-ref.json`).

### Is it one slice? (INVEST)

- Independent: yes, apart from `statusLabel` (below). Stylesheet and tables are on main.
- Negotiable: yes. Valuable: yes, the dashboard and customer pages need it. Estimable: yes. Small: about 260 lines, one pull request. Testable: yes, by the record above.

One slice; no split proposed.

### Decisions for Plan (each with my proposed default)

1. **Where `statusLabel` comes from.** Port it here, whole (all six kinds, about 15 lines, into `src/lib/format.ts`), checked against RISC-14's recorded inputs, and take it out of RISC-28's scope; or wait for RISC-28. Default: **port it here**: it is small, its tables are on main, its record exists, and waiting holds the dashboard behind two cards instead of one.
2. **Criteria.** Proposed at Plan: each chart draws exactly what the old one drew for the 35 recorded input sets; the line chart's hover matches; `statusLabel` matches on all recorded inputs; existing tests unchanged; pipeline green.
3. **Consequence.** Default: **contained** (display code in a new app; no data, security, money or other teams' code).

### Decisions I took myself (SA-3)

- Side-by-side from the old classes with stubbed decorators, as RISC-14 did for the pipes, rather than rendering the old Angular app: no old app runs on this machine, and the template expressions are copied into the harness one for one (each `[attr.x]` and `[style.*]` binding becomes one recorded string).
- The hover is recorded with an SVG 600 units wide at x 0, so pixel and view-box units match; Build's test sets the same width.
- Ran change readiness with `--intent` and no `--run`: nothing is built yet to compare.

### Gaps

- `.prime/facts.md` is a programme file outside this repository; the reference-gates line is written there but not committed (the programme repository is the person's).

## Plan, the card lead, 2026-12-14

### Known differences

One, found by the fresh reader (below):

- **Hovering a line chart that has no data.** The old chart sets its hover index to 0 on a mouse move over an empty chart (and keeps a stale index when the data shrinks), then its template reads a datum that is not there and throws; Angular logs the error and that chart stops updating. Proposed category: **intended difference**: the new chart draws no cursor, dot or tooltip when the hovered datum does not exist, and throws nothing. No page passes an empty trend today (the dashboard always sends 30 days), so no person would see the old error in normal use.

Two things the record cannot hold, and what the design does about each:

- **What the browser does with a style value.** Angular and Svelte both set a bound style through the DOM's style property, so the browser serialises it the same way in both (a long percentage may be shortened, a colour may read back as `rgb(...)`). The tests compare a style by setting the recorded value on a probe element and comparing the two serialisations, not the raw strings.
- **The element that hosts each chart.** In the old app each chart sits in its own element (`app-line-chart`, `app-bar-chart`, `app-donut-chart`, `app-bar-list`). The new components draw the same host element around the same markup, as RISC-19's components do (`app-pagination` and the others), so a page or stylesheet rule that selects it keeps working.

### Design

- `src/lib/charts.ts`: the `Datum` and `Series` types, `CHART_COLORS` and `niceMax`, copied from the old file (no Svelte in it, so the Node test project can import it).
- Four components in `src/lib/components/`: `LineChart.svelte`, `BarChart.svelte`, `DonutChart.svelte`, `BarList.svelte`. Each takes the old inputs as props with the old names and defaults, computes what the old `ngOnChanges` computed as `$derived` values (same formulas, same order of operations, so the floating-point strings match), and draws the old template inside its old host element, fixed attributes included (`preserveAspectRatio="none"`, `rx="3"`, `r="4"`, the cursor's `y1="6"`, the tick text's `x="2"`, `text-anchor="middle"`, the donut's `viewBox="0 0 42 42"` and circle geometry and `stroke="var(--border)"`, the total and caption positions). No whitespace between sibling elements where the old template had only whitespace (Angular drops it, Svelte keeps a space): the bar-list row must read `Structuring31`, as the old one does. Angular's `[attr.x]` becomes `x={...}`, `[style.height.px]` becomes `style:height="{h}px"`, `*ngFor` becomes `{#each}`, `*ngIf` becomes `{#if}`.
- The line chart keeps a `hover` index in `$state` (-1 for none); `onmousemove` on the SVG and `onmouseleave` on the outer `div` do what the old handlers did, reading the SVG's own bounding box. The cursor, dot and tooltip draw only when `data[hover]` exists (the known difference above).
- `statusLabel(value, kind = 'plain')` in `src/lib/format.ts`, the old pipe's body, using the label tables already in `src/lib/core/utils/workflow.ts` (if the person agrees to port it here; else the donut and bar list import it from RISC-28 once merged and this card waits).
- `src/lib/index.ts` exports the four components, `CHART_COLORS`, the two types and `statusLabel`.

### Roadmap (Build, each step one commit with its tests green)

1. `statusLabel` in `format.ts`, exported.
2. `charts.ts` and `LineChart.svelte` with hover.
3. `BarChart.svelte`.
4. `DonutChart.svelte` and `BarList.svelte`.
5. Exports in `index.ts`; the full pipeline green; the sensitivity check (`prime:evidence`) against the chart tests.

### Tests (for Test design)

- One browser spec per chart (`src/lib/components/<Chart>.svelte.spec.ts`), named by criterion: render each input set of `docs/cards/RISC-27-sbs/scenarios.mjs`, read the drawn values back from the DOM into the shape of `golden-ref.json`, and compare, the recorded container texts included (bar-list row, donut legend item, bar legend item, tooltip). Each spec also checks the old fixed attributes once. Hover: the SVG exactly 600 pixels wide (checked), mouse moves at `clientX = svg left + recorded position`, then a mouse leave; the recorded index is compared through the tooltip's label, not read from the DOM. Plus one test that hovers an empty chart and a chart whose data shrinks under the hover.
- A Node spec for `statusLabel` against RISC-14's recorded 184 inputs.
- An acceptance check that the existing test files are unchanged (as RISC-11, RISC-12 and RISC-24 did), and that the recorded files (`RISC-27-sbs/scenarios.mjs`, `RISC-27-sbs/golden-ref.json`, `RISC-14-sbs/golden-ref.json`) are byte-identical to their Plan commit, so a build cannot regenerate the record to match itself.

### Proposed criteria (the person's to agree; the default of the Plan question)

- **AC1** Each of the four charts, given each of the 35 recorded input sets (`docs/cards/RISC-27-sbs/golden-ref.json`), draws what the old one drew: every recorded attribute, text (the whole text of rows, legend items and the tooltip too) and style, styles compared as the browser serialises them, including the old behaviour for empty, zero, negative and missing values.
- **AC2** The line chart's hover: at each of the six recorded mouse positions the cursor line, dot and tooltip match the old ones; leaving the chart hides them.
- **AC3** Each chart takes the old inputs with the old names and default values, uses the old colour list, and draws the old elements, class names and fixed attributes inside its old host element.
- **AC4** `statusLabel` gives the old pipe's output for all 184 inputs RISC-14 recorded.
- **AC5** The reference's gates, as `.prime/facts.md` lists them: the new code passes `npm run check` (TypeScript strict and svelte-check, `tsconfig.json`) with no errors or warnings. Not carried over: linting (the reference has none) and coverage (the reference's `karma.conf.js` reports it with no threshold).
- **AC6** The existing tests and the recorded files of the side-by-side are unchanged, the existing tests pass, the new tests pass, and the pipeline on the latest commit is green.
- **AC7** Hovering a line chart where the hovered point does not exist (no data, or data that shrank) draws no cursor, dot or tooltip and raises no error (the known difference above).

### Decisions I took myself (SA-3)

- One spec per chart rather than one for all four: a failure names the chart.
- The scenario and golden files stay in `docs/cards/RISC-27-sbs/`, and the specs import them from there, as RISC-14's side-by-side did; nothing is copied.

### The fresh reader's findings (Archie, 2026-12-14), and what I did

1. Fixed template attributes were neither recorded nor in a criterion: now in the design, the tests and AC3.
2. Hovering an empty line chart throws in the old app, unrecorded: now a known difference with a proposed category, AC7, and a test.
3. Whitespace between the bar-list label and value differs between Angular and Svelte: the harness now records the whole text of rows, legend items and the tooltip (`golden-ref.json` regenerated, still 35 sets, 0 throws); the design says how to write the markup; AC1 covers it.
4. Hover positions assumed the SVG at x 0: the tests now offset by the SVG's left edge and check its width; the index is compared through the tooltip's label.
5. The record could be regenerated by a builder: AC6 and the unchanged-files check now pin the three recorded files.
6. `statusLabel` conditional in the design but assumed by the roadmap: the question says that porting it here takes it out of RISC-28's scope; if the person says wait, step 1 is dropped and Build waits for RISC-28.

Size after the findings: still about 260 lines of source.

### The person's answer (RISC-Q46, 2026-12-14)

All three defaults taken: AC1 to AC7 as written above are the card's criteria; `statusLabel` is ported on this card and leaves RISC-28's scope; the card is contained, one verifier.

Consequence: contained (display code in the new app; no data, security, money or other teams' code)

## Test design, Tess, 2026-12-14

Tests commit `f43486e` (tests only, before any build), on draft pull request [#11](https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/11).

### Tests by criterion

| Criterion | Test | How |
|---|---|---|
| AC1 | `src/lib/components/{LineChart,BarChart,DonutChart,BarList}.svelte.spec.ts`, tests `AC1 "<input set>": ...` (35, one per recorded input set), plus `AC1 the record holds ...` per chart | Renders the set of `scenarios.mjs`, reads attributes, whole texts (`textContent`, not trimmed) and inline styles back from the DOM, compares with `golden-ref.json`. A style matches when the browser holds what it holds for the recorded string, set either through the style property (Angular's way) or the style attribute (Svelte's first render): the two can differ in a long number's last digit (`0.0651238%` and `0.0651239%`). |
| AC2 | `LineChart.svelte.spec.ts`, `AC2 "<input set>": ...` (10 sets with a recorded hover) | Box 600 px wide, 40 px from the body's edge (whole pixels, checked), the app's stylesheet loaded (`.chart__svg` 100% wide); a mousemove at the SVG's left + each recorded position; cursor x1/x2, dot cx/cy, tooltip left, value, label and whole text compared; the record's index is checked through the datum's label; mouseleave on `.chart` then hides all. |
| AC3 | each chart spec, `AC3 with no inputs ...`, `AC3 with data ...`; `AC3 the library exports the old colour list` | Host element (`app-line-chart`...) as the only child, element tags, classes and fixed attributes; defaults by rendering with no props; `CHART_COLORS` from `#lib`. |
| AC4 | `src/lib/format.status-label.spec.ts` | `statusLabel` from `format.ts` against RISC-14's 184 recorded inputs (all kinds). |
| AC5 | observed | The pipeline's Check step on the last commit prints `svelte-check found 0 errors and 0 warnings` and passes (the step fails on errors only, so read the warnings count in its log). |
| AC6 | `tests/acceptance/RISC-27-AC6-tests-unchanged.test.mjs`; the rest observed | Blob hashes of the 97 test files on main `19bd306` and of the three recorded files at `17e77c3`; the card's tests present and named by criterion. Observed: job `ci` green on the last commit (acceptance, check, build, unit, e2e). |
| AC7 | `LineChart.svelte.spec.ts`, two `AC7 ...` tests | Hover an empty chart, and a 30-day chart hovered at its last point then given 7 points: no cursor, dot or tooltip, no error reported on `window`, and the chart still draws and hovers the new data as recorded. |

Helper: `src/test-helpers/charts.ts` (loads `scenarios.mjs` through `import.meta.glob`, because a plain import makes svelte-check type-check that recorded file, which must not change).

### Step 3: the tests can pass

Stand-ins that replay the record and compute nothing (each finds the recorded set matching its props and draws the recorded strings inside the old markup; `statusLabel` looks up RISC-14's record), copied into the worktree for the run only, then deleted; kept in the programme's scratch folder `.prime/tmp/RISC-27/tess/standin/`. Run in Playwright's image: first 13 failures, all faults in the tests, fixed: a fractional left edge (a MouseEvent's `clientX` is whole), the style-serialisation path above, the SVG not 600 px wide without the app's stylesheet at a set height, a rerender that kept the earlier unit. Final: **63 of 63 pass**. Two mutants of the stand-in (a space between the bar-list label and value; hover ignoring the SVG's left) fail 20 tests.

### Red run

[Run 49256046678](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49256046678) on `f43486e`: acceptance 48 of 48, check 0 errors 0 warnings, build and build output pass; unit tests fail in the 5 new files only (56 other files pass), e2e skipped. All 58 failures are the missing build: `src/lib/index.ts exports no component LineChart` (25), `DonutChart` (9), `BarChart` (11), `BarList` (10); `CHART_COLORS` undefined (2, AC3); `src/lib/format.ts exports statusLabel` (1, AC4). The 5 record checks pass.

### Sensitivity check Build must run (after green, with `bin/prime-sensitivity`)

Each in a copy; the named test must fail (KILLED):

1. Bar list: a space or newline between the row's `<span>` and `<strong>`: `AC1 "dashboard alerts by scenario"` (BarList).
2. Bar chart: the title's value written as `{x.values[i]}`-style interpolation that renders `undefined` as empty (drop the `String(...)`/`format`): `AC1 "missing values in a series"` (BarChart).
3. Line chart: hover from `e.clientX` without `- rect.left`: `AC2 "dashboard 30 days, unit alerts"`.
4. Line chart: remove the guard that draws hover only when `data[hover]` exists: `AC7 when the data shrinks under the hover ...`.
5. `statusLabel`: remove the `sar|kyc|pep|edd|ach|ubo` rule: `AC4 statusLabel gives the old pipe's output ...`.
6. `niceMax`: `Math.ceil` to `Math.round`: `AC1 "14 days"` (LineChart; max 12 gives 20, rounded 10).

### For Build

- Export `LineChart`, `BarChart`, `DonutChart`, `BarList` and `CHART_COLORS` from `src/lib/index.ts`; `statusLabel` from `src/lib/format.ts`.
- Each component's only top-level element is its host (`app-line-chart` and so on); the line chart's `onmouseleave` goes on `div.chart` (the test dispatches it there, as the old template had it).
- Texts are compared whole: no whitespace between sibling elements where the old template had none (tooltip, legend items, bar-list rows, `<title>`).

## Build, Engie, 2026-12-14

Commits on `card/RISC-27`, one per roadmap step, each with its tests green before the next: `6704446` (step 1, `statusLabel`), `a225a29` (step 1 fix, below), `bd3132c` (step 2, `charts.ts` and `LineChart.svelte`), `2d8b247` (step 3, `BarChart.svelte`), `5473b21` (step 4, `DonutChart.svelte` and `BarList.svelte`), `5d3a9fd` (step 5, exports). The acceptance tests of `f43486e`, every existing test and the three recorded files are unchanged (AC6's test checks it).

### Proof per criterion

Pipeline on `5d3a9fd`, the last code commit: [run 49259970412](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49259970412), job `ci`, **success**: acceptance 48 of 48, check 0 errors 0 warnings, build output 2 of 2, unit 1033 of 1033 (61 files), e2e 33 of 33. The commit that adds this section changes only this file; its run is read before Build is reported done.

| Criterion | Test | Result on `5d3a9fd` |
|---|---|---|
| AC1 | `AC1 ...` in `LineChart`, `BarChart`, `DonutChart`, `BarList` `.svelte.spec.ts` (35 input sets and 4 record checks) | pass |
| AC2 | `AC2 ...` in `LineChart.svelte.spec.ts` (10 sets, 6 positions each where recorded) | pass |
| AC3 | `AC3 ...` in the four chart specs | pass |
| AC4 | `src/lib/format.status-label.spec.ts` (2 tests, 184 inputs) | pass |
| AC5 | Check step: `svelte-check found 0 errors and 0 warnings`, then `tsc -p src/lib/core/tsconfig.json` clean | pass |
| AC6 | `tests/acceptance/RISC-27-AC6-tests-unchanged.test.mjs` (3 tests); job `ci` green | pass |
| AC7 | the two `AC7 ...` tests in `LineChart.svelte.spec.ts` | pass |

Card tests: 63 in the five spec files (line 26, bar 12, donut 11, bar list 12, `statusLabel` 2) plus AC6's 3.

### Sensitivity check

Run with `prime-sensitivity` on copies in the programme's scratch folder `.prime/tmp/RISC-27/sens/` (runner and records `m1.json` to `m6.json` copied to `docs/cards/RISC-27-sensitivity/`); browser mutants in Playwright's image. Each baseline passed on the unmodified copy. **6 of 6 killed.**

| # | Recipe (in a copy) | Named test | Verdict |
|---|---|---|---|
| 1 | `BarList.svelte`: `</span><strong>` to `</span> <strong>` | `AC1 "dashboard alerts by scenario"` | KILLED |
| 2 | `BarChart.svelte`: title `{format(s.values[i])}` to `{s.values[i]}` | `AC1 "missing values in a series"` | KILLED |
| 3 | `LineChart.svelte`: `(e.clientX - rect.left)` to `e.clientX` | `AC2 "dashboard 30 days, unit alerts"` | KILLED |
| 4 | `LineChart.svelte`: both `{#if point}` to `{#if hover >= 0}` (hover drawn without the datum) | `AC7 when the data shrinks under the hover` | KILLED |
| 5 | `format.ts`: the `sar|kyc|pep|edd|ach|ubo` line removed | `AC4 statusLabel gives the old pipe's output` | KILLED |
| 6 | `charts.ts`: `Math.ceil(v / mag)` to `Math.round(v / mag)` | `AC1 "14 days"` | KILLED |

### Size

New and changed source: 288 lines (`charts.ts` 22, `LineChart.svelte` 79, `BarChart.svelte` 61, `DonutChart.svelte` 53, `BarList.svelte` 32, `format.ts` +21, `core/reference.ts` +11 net, `index.ts` +5 net), under the 400-line limit.

### Compared, not compared, known differences

- **Compared:** 35 recorded input sets (line 11, bar 9, donut 7, bar list 8): every recorded attribute, whole text and style (styles as the browser serialises them), the line chart's hover at its recorded positions, and `statusLabel` on RISC-14's 184 recorded inputs.
- **Not compared:** styles are compared as the browser serialises the recorded value, not as raw strings (the browser may shorten a long percentage's last digit). The old app was not rendered: the record comes from the old classes run with Angular's decorators stubbed (Assess).
- **Known differences:** one, as Plan agreed: hovering a point that does not exist (no data, or data that shrank under the hover) draws no cursor, dot or tooltip and throws nothing; the old chart threw (AC7).

### Decisions I took myself (SA-3)

- `statusLabel` reads the label tables through `src/lib/core/reference.ts` (four tables added to its `WorkflowModule` shape), not from `core/utils/workflow.ts` directly: a direct import makes svelte-check report that pinned reference file's type imports (5 errors, AC5). Same door the dashboard already uses for `ROLE_LABEL` (RISC-11). It also loads the mock modules that door globs eagerly; the app already loads them.
- Each component's library export was added in the step that built it, not all in step 5, because the specs reach the components through `#lib`; step 5 then added the two types and `statusLabel`.
- `hover` lives in `$state` and the drawn point is `$derived` (`hover >= 0 ? data[hover] : undefined`); cursor, dot and tooltip draw only when that point exists (AC7).
- Markup is written with tags abutting (`><`) wherever the old template had only whitespace between elements, so whole texts match Angular's (`Structuring31`, `Low99`, `1 casesDec 1`).
- The step-1 commit imported the tables directly and failed `npm run check`; the fix is a new commit (`a225a29`), not a rewrite.
- Locally the e2e run in Playwright's image timed out waiting for its web server (the worktree is on a Windows-mounted drive); the pipeline's e2e passed 33 of 33, which is the proof.

## Build again, after the blind review, the card lead, 2026-12-14

The blind review (send-back on the card, head `9938da6`) found two mutants the tests did not kill. Both are gaps in the inputs, not faults in the code: no source file changes. Following SA-2, the acceptance tests of `f43486e` and the recorded files stay unchanged (AC6 checks it); the new inputs are new tests beside them.

| Finding | What I added | Inputs from |
|---|---|---|
| 1. `statusLabel` (AC4): dropping the alert or case table still passed, as the 184 recorded inputs never used a table entry whose label differs from the fallback | `src/lib/format.status-label.tables.spec.ts` (3 tests): every entry of the five old label tables (24 keys) under each of the six kinds and the default, 168 inputs; a check that each table gives at least one label differing from the fallback (`closed_fp` alert, `sar_filed` case, `rejected` sar, `analyst` role, `high_risk_geo` scenario) | the old pipe, `docs/cards/RISC-27-review/characterise-review.mjs` writes `golden-review.json` |
| 2. `BarList` (AC1): `Math.max(0, ...)` to `Math.max(1, ...)` still passed, as no set had its largest value between 0 and 1 | `src/lib/components/BarList.under-one.svelte.spec.ts` (4 tests): three sets with the largest value 0.5, 0.8 (money) and 0.04, read back as the first spec reads them | the old `BarListComponent`, same script and file |

To regenerate: `node docs/cards/RISC-27-sbs/build-ref.mjs <risc-lab>` then `node docs/cards/RISC-27-review/characterise-review.mjs`.

### Sensitivity check, the reviewer's mutants

Mutants 7 to 12 in `docs/cards/RISC-27-sensitivity/run.sh`, records `m7.json` to `m12.json` beside it; run with `prime-sensitivity` in copies under the programme's scratch folder `.prime/tmp/RISC-27/sens/`, each baseline passing first.

| # | Recipe (in a copy) | Named test | Verdict |
|---|---|---|---|
| 7 | `format.ts`: `alert: ALERT_STATUS_LABEL` to `alert: {}` (the reviewer's first mutant) | `AC4 statusLabel gives the old pipe's output for every table entry` | KILLED |
| 8 | `format.ts`: `case: CASE_STATUS_LABEL` to `case: {}` (the reviewer's first mutant) | same | KILLED |
| 9 | `format.ts`: `sar: SAR_STATUS_LABEL` to `sar: {}` | same | KILLED |
| 10 | `format.ts`: `role: ROLE_LABEL` to `role: {}` | same | KILLED |
| 11 | `format.ts`: `scenario: SCENARIO_LABEL` to `scenario: {}` | same | KILLED |
| 12 | `BarList.svelte`: `Math.max(0, ` to `Math.max(1, ` (the reviewer's second mutant) | `AC1 "largest value under one"` | KILLED |

**6 of 6 killed**; with the first six, 12 of 12. Two runs had to be repeated for reasons of the runner, not the code: the first runs of 7 to 9 reused a scratch copy whose `node_modules` link already existed (the command now links only when missing), and the first run of 11 failed its baseline on a Vite cache rename (`EACCES`) on the shared `node_modules` of the Windows-mounted drive; rerun alone, its baseline passed.

### Proof on the final code commit

Pipeline on `5180a15`: [run 49279087560](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49279087560), job `ci`, **success**: acceptance 48 of 48, check 0 errors 0 warnings, build output 2 of 2, unit 1040 of 1040 (63 files, the two new ones included: tables 3, under one 4), e2e 33 of 33. Every criterion's tests ran in it (AC5 read from the Check step). The commit that adds this paragraph changes only this file; its run is read before Build is reported done. The pull request description's Compared part is updated to match.

### Decisions I took myself (SA-3)

- New tests beside the acceptance tests of `f43486e`, not edits to them, and a new record file rather than a regenerated `golden-ref.json`: SA-2, and AC6 pins both.
- The tables spec covers every table entry under every kind, not only the four inputs the reviewer named, so that emptying any of the five tables fails it (mutants 7 to 11).

### Compared, not compared, known differences (updated)

- **Compared:** as above, plus `statusLabel` on 168 more inputs (every old table entry under each kind) and three more bar list sets whose largest value is under one.
- **Not compared** and **Known differences:** unchanged.

## Build again, after the second blind review, the card lead, 2026-12-14

The second blind review (send-back on the card, head `793d2f3`) found two more surviving mutants, the same gap as its BarList finding on the other two scaled charts: no line or bar set had every value between 0 and 1, so the axis floor of 1 could not be told from 0. The code matches the old formulas; only inputs were missing. No source file changes. As before (SA-2), the acceptance tests of `f43486e` and `golden-ref.json` stay unchanged; the new inputs are new tests beside them.

| Finding | What I added | Inputs from |
|---|---|---|
| 1. `LineChart.svelte:22` (AC1): `Math.max(..., 1)` to `Math.max(..., 0)` passed | `src/lib/components/LineChart.under-one.svelte.spec.ts` (5 tests): two sets, every value in (0, 1) (four points 0.2 to 0.9 with a unit, and one point 0.04); the drawing (AC1) and the six recorded hover positions (AC2), since the dot's height depends on the axis too | the old `LineChartComponent`, `characterise-review.mjs` (now also records line and bar) into `golden-review.json`, keys `line` and `bar` |
| 2. `BarChart.svelte:18` (AC1): `Math.max(1, ...)` to `Math.max(0, ...)` passed | `src/lib/components/BarChart.under-one.svelte.spec.ts` (3 tests): one series of 0.3, 0.6, 0.15, and two series (legend) of 0.4, 0.8 and 0.25, 0.5 | the old `BarChartComponent`, same script and file |

Regenerating `golden-review.json` left its `statusLabel` and `barList` parts identical to `793d2f3` (checked by comparing the parsed files).

### Sensitivity check, the second review's mutants

| # | Recipe (in a copy) | Named test | Verdict |
|---|---|---|---|
| 13 | `LineChart.svelte`: `d.value), 1)` to `d.value), 0)` | `AC1 "every value under one"` (line) | KILLED |
| 14 | `BarChart.svelte`: `Math.max(1, ...series` to `Math.max(0, ...series` | `AC1 "every value under one"` (bar) | KILLED |

**2 of 2 killed**, each baseline passing first; records `m13.json`, `m14.json` in `docs/cards/RISC-27-sensitivity/`. With the earlier ones, 14 of 14.

### Compared, not compared, known differences (updated)

- **Compared:** as above, plus two line chart sets (drawing and six hover positions each) and two bar chart sets whose every value is under one.
- **Not compared** and **Known differences:** unchanged.

## Verify, two verifiers, Verify, 2026-12-15

Combined verdict: SEND BACK to Build (Tess sends back; Scully accepts). Head 1ed71d3, PR 11, green run 49315038968; first red run 49256046678.

### Tess (opus): SEND_BACK
Pipeline green on head 1ed71d3 and the first run was red. Two differences no answer accepts, both unseen by the tests: the line chart adds role="presentation" to its div and svg in all 18 sets (AC1, AC3), and bar-list widths serialise differently ("customer channel mix, money"), which the styleAs() match masks. statusLabel, hover and AC7 hold; recorded values match her old-app run.

| AC | Result |
|---|---|
| AC1 | No (role attribute; bar list width serialisation, masked by styleAs) |
| AC2 | Yes, apart from the role attribute |
| AC3 | No (role attribute) |
| AC4 | Yes (356 inputs identical) |
| AC5 | Yes |
| AC6 | Yes |
| AC7 | Yes |

Full verdict: .prime/tmp/RISC-27/verifier-1/verdict.md. Sensitivity check not run (owed before Offered).

### Scully (sonnet): ACCEPT
Pipeline green on head 1ed71d3. Rebuilt the old-app record byte-identical. check is clean, 1048 unit and 48 acceptance tests pass. Four mutants of her own each failed a test. All seven criteria hold. Open points: the record was rebuilt with the builder's own scripts, and she did not rerun e2e.

Full verdict: .prime/tmp/RISC-27/verifier-2/verdict.md.

### For the accept question
- Tess: A line chart with no input bound draws ticks 0, 1, 1 where the old drew an empty grid; no old page leaves the input unbound.
- Tess: Data changing under a hover while the hovered index still exists was not tested (old kept the tooltip on the new point).
- Scully: The comparison record was regenerated with the builder's own scripts, not an independent path; bytes match.
- Scully: E2E was seen green in the pipeline only, not rerun by her.

### Send back to Build
Remove the added role="presentation" on div.chart and svg.chart__svg of the line chart, or have a person accept it as a difference. Make bar list widths serialise as the old ones did (e.g. 0.0651238% not 0.0651239%), or have a person accept that. Make the AC1 and AC3 tests see added attributes and drop the two-way styleAs() match unless accepted.

## Build again, after Verify's send-back, Ripley, 2026-12-15

Verify (Tess) found two differences the tests could not see. Both are fixed in the code, and new tests beside the unchanged acceptance tests of `f43486e` now see them (SA-2: the earlier tests, `styleAs()` included, stay as they are; the new tests do not use it). No person was asked to accept either difference.

| Finding | Fix (`233659a`) | New test (`49b9e11`, type fix `eaa010d`) |
|---|---|---|
| 1. `role="presentation"` on the line chart's `div.chart` and `svg.chart__svg` (AC1, AC3) | Both removed. Svelte's `a11y_no_static_element_interactions` warning on the two mouse handlers is silenced with a `svelte-ignore` comment (compiled away; `npm run check` 0 errors, 0 warnings), as the old elements had no role | `src/lib/components/charts.as-old.svelte.spec.ts`, `AC3 "<set>": every element has exactly the old template's attributes`: walks every element under each host and compares its attribute names with the old template's (a table from risc-lab `cba2465` `charts.components.ts`, static and bound), at rest and, for the line chart, at each recorded hover |
| 2. Bar list width serialised `0.0651239%` where the old held `0.0651238%` (AC1) | Every bound style on the four charts now goes through `src/lib/components/old-style.ts`, an action that sets each property with `style.setProperty`, in the old binding order, removing it when the value is null, as Angular's renderer did. Svelte's `style:` directive writes the first render through the style attribute, which Chromium serialises differently for a long number | same file, `AC1 "<set>": every style attribute is the old renderer's`: the element's whole `style` attribute against a probe given the recorded values one by one through `style.setProperty` in the old order. One way only, so order, extra properties and serialisation all count |
| Inputs | | the 35 sets of `golden-ref.json` and the 7 line, bar and bar list sets of `golden-review.json`: 84 tests |

### Red, then green

- Tests only, on `eaa010d`: [run 49474116039](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49474116039) **failure**: unit 14 failed, 1118 passed. The 14: `AC3` for all 13 line sets (the role) and `AC1 "customer channel mix, money"` (the width). Check passed. The run before it, on `49b9e11`, failed at Check on a type error in the new spec ([run 49473526439](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49473526439)); `eaa010d` fixes only that.
- Locally on `233659a` (macOS, Node 24.22.3, Chromium native): `npm run check` 0 errors 0 warnings (444 files), acceptance 48/48, unit 1132/1132 (66 files). The pipeline run on the head is in the stage comment.

### Sensitivity check, Verify's findings

Runner `docs/cards/RISC-27-sensitivity/run-verify.sh`, copies in the programme's `.prime/tmp/RISC-27/ripley/sens/`, records `m15.json` to `m18.json` beside the runner; each baseline passed first.

| # | Recipe (in a copy) | Named test | Verdict |
|---|---|---|---|
| 15 | `LineChart.svelte`: `role="presentation"` put back on `div.chart` | `AC3 "dashboard 30 days, unit alerts"` | KILLED |
| 16 | `BarList.svelte`: `use:oldStyle` back to `style:width` and `style:background` | `AC1 "customer channel mix, money"` | KILLED |
| 17 | `old-style.ts`: `setProperty` replaced by appending to `cssText` | `AC1 "customer channel mix, money"` | KILLED |
| 18 | `BarList.svelte`: background bound before width | `AC1 "dashboard alerts by scenario"` | KILLED |

**4 of 4 killed**; with the earlier ones, 18 of 18.

### Size

Source changed: 39 lines added, 14 removed (`old-style.ts` 18 new). Total new source about 330 lines, under 400.

### Decisions I took myself (SA-3)

- Fixed both rather than asking a person to accept them: each fix is small and brings the drawing back to the old one exactly.
- All bound styles go through `oldStyle`, not only the bar list's width, so no other long value can serialise differently.
- `oldStyle` is a Svelte action, so the style is set after mount in the browser: a server-rendered page would carry no inline chart style until hydration. No page draws a chart yet, and the old app rendered only in the browser.
- The old template's attributes are written as a table in the new spec, read from `charts.components.ts` at `cba2465` (my own clone in the programme's `.prime/tmp/RISC-27/ripley/ref`), not taken from the verifier's record.

### For the accept question (from Verify, still open, not criteria)

- A line chart with no input bound draws ticks 0, 1, 1 where the old drew an empty grid; no old page leaves the input unbound.
- Data changing under a hover while the hovered index still exists was not tested.

### Compared, not compared, known differences (updated)

- **Compared:** as above, plus every element's attribute names and every whole style attribute, one way, for 42 sets and every recorded hover.
- **Not compared:** unchanged. **Known differences:** unchanged (AC7 only).

## Verify, two verifiers, Verify, 2026-12-15 (second round)

Combined verdict: ACCEPT (both accept). Head 8938da1, PR 11, green run 49474690442; red run 49256046678 (a later red run, 49474116039, is on the tests-only commit of the fix).

### Tess (opus): ACCEPT
Pipeline green on head 8938da1, red run 49256046678. Old and new agree on 246 of 255 records over 66 inputs, hover, two browsers and locales. The only difference is the accepted empty-hover change (AC7). 40 of 41 mutants killed; the survivor (all-negative bar list) is outside every criterion. Also outside: svelte-check passes on warnings.

### Scully (sonnet): ACCEPT
Pipeline green on 8938da1. My own old Angular against new Svelte run over 41 scenarios, with hover and statusLabel, matched except the accepted AC7 empty-hover difference. check clean, 1133 unit tests pass, two mutants caught. Open: PR conflicts with main in reference.ts; bare-mounted line chart differs, unreachable.

Full verdicts: .prime/tmp/RISC-27/verifier-1/verdict.md, .prime/tmp/RISC-27/verifier-2/verdict.md. Scully did not regenerate golden-ref.json from the old app; Tess did (175 of 175 agree).

### For the accept question
- Tess: A bar list whose values are all negative is outside the 35 recorded sets. The new matches the old, but no card test guards it.
- Tess: `npm run check` exits 0 on svelte-check warnings, so a later warning would not turn the pipeline red.
- Scully: PR 11 conflicts with current main in src/lib/core/reference.ts; needs a rebase before merge, and the pipeline has not run on the merged result.
- Scully: A line chart mounted with no `data` input: old drew no grid or ticks; new draws them. Unreachable, the app always binds data.
