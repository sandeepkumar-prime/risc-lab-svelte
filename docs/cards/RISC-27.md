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
