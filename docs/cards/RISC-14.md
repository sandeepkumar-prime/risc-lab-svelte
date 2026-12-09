# RISC-14: Shared components, pipes and directives

Slice of RISC-1. Branch `card/RISC-14`, made from main at `6589134` (which holds the RISC-7 scaffold, merged in pull request 2).

## Assess, the card lead, 2026-12-09

### In one paragraph

The card asks to port the old app's `shared` folder to the new Svelte app. That folder is bigger than its description suggests: **21 components, 8 formatting pipes and 3 directives** (about 1,090 lines), and a third of it cannot be built yet because it uses code that other cards have not yet ported. It is **not one slice**. I propose splitting it into four cards, in an order where each one merges on its own and leaves main working. The split is the one question for a person.

### Where the application sits

- New app: the repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node 24, from RISC-7).
- Old app (read only): `risc-lab`, folder `src/app/shared/`, at commit `cba2465`.

| Old file | What it holds | Lines |
|---|---|---|
| `components/ui.components.ts` | 14 components: page header, stat card, badge, risk score, avatar, pagination, sort header, empty state, error state, skeleton, tabs, timeline, notes, modal | 387 |
| `components/charts.components.ts` | 4 charts: line, bar, donut, bar list (hand-drawn SVG, no chart library) | 211 |
| `components/icon.component.ts` | the icon set (50 SVG paths) | 74 |
| `components/overlay.components.ts` | confirm dialog, toast container | 75 |
| `pipes/pipes.ts` | 8 formatting pipes: relative time, money, status label, initials, country name, file size, flag, is-past | 98 |
| `pipes/pipes.spec.ts` | the folder's only unit spec, 18 tests | 107 |
| `directives/directives.ts` | has-role, click-outside, autofocus | 49 |
| `animations.ts`, `load-state.ts`, `shared.module.ts` | fade and slide animations, a loading-state helper, the Angular module | 86 |

### What depends on other cards

| Part | Needs | From card |
|---|---|---|
| status-label pipe, badge (uses it), country-name pipe | status labels (`core/utils/workflow.ts`), country list (`core/mock/reference-data.ts`) | RISC-8 Core models and utils (Ready to plan) |
| timeline, notes | the `TimelineEvent` and `Note` types (`core/models`) | RISC-8 |
| has-role directive, load-state helper | the auth service, the error message helper (`core/interceptors`) | RISC-11 Auth feature (Plan) |
| toast container, confirm dialog | the toast and confirm services | RISC-12 Shared services (Next) |

Everything else (icon, the other 11 UI components, the 4 charts, 6 of the 8 pipes, click-outside, autofocus, animations) depends on nothing that is not already on main.

### Baseline (before the change)

- Pipeline on main at `6589134`, [run 48256151258](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48256151258): green. Acceptance checks 17 of 17, build output 1 of 1, unit 2 of 2, e2e 3 of 3; check and e2e type check clean.
- On this machine (Node 24.22.1): `npm ci`, `npm run check`, `npm run typecheck:e2e` and `npm run build` pass. `npm run test:unit` runs its Node test (1 of 1) but cannot start Chromium for the browser test: the machine lacks the system library `libnspr4` (`npx playwright install --with-deps chromium` needs root package installs, which I did not make). The pipeline is the proof for browser tests.

### Commands (the new app's own)

`npm ci`, `npx playwright install --with-deps chromium` (once), `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:unit`, `npm run test:e2e`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`.

### Change map

- New code lands in `src/lib/` (for example `src/lib/format.ts` for the formatting functions, `src/lib/components/*.svelte` for components, `src/lib/actions.ts` for click-outside and autofocus, Svelte transitions for the two animations), exported through `src/lib/index.ts`.
- The global stylesheet, if this card takes it (see below): `src/app.css`, imported once by `src/routes/+layout.svelte`.
- Tests: the ported pipe spec beside `src/lib/format.ts` (Vitest), component tests in the browser project, acceptance tests in `tests/acceptance/`.
- Nothing existing is changed apart from `src/lib/index.ts` and `src/routes/+layout.svelte`.

### The old app's gates

Already decided for this programme in RISC-6 and RISC-7 (unit specs in Vitest, e2e in Playwright, TypeScript strict with the old app's extra flags, `svelte-check` in place of Angular's strict templates, no lint, no coverage threshold, bundle budgets left for the first card that ports pages). Nothing new for this card.

### Change readiness

Verdict: **proceed with review**. The change adds new files and touches no existing behaviour; the tool could not see a codebase assessment of the new app, a measured pipeline gate, or a built head to compare, so it does not say "proceed". Card: `.prime/tmp/RISC-14/readiness/changes/Port-the-reference-shared-folder-UI-2026-12-09.md` in the programme folder.

### Side-by-side

The old shared folder has no pages of its own, so the side-by-side for this card is a run of the **formatting functions**, old against new, over a fixed set of inputs.

- Harness: `docs/cards/RISC-14-sbs/` on this branch. `build-ref.mjs <path to risc-lab>` turns the old pipes into plain modules; `characterise.mjs ref` records their output to `golden-ref.json` (committed); `characterise.mjs <new module>` runs the new functions on the same inputs and prints each difference. The clock is fixed at 2026-12-09 12:00 UTC so relative times repeat.
- **Inputs: 437** (all 8 pipes, including empty, null, negative, very large, other currencies, every known status in every kind).
- **Differences: not measurable yet**: there is no new code. Proof the harness can see a difference: a faithful copy gives **0 differences**; a copy with the file-size function broken gives **8**.
- Odd behaviour of the old app the port must keep (the harness will catch any change):
  - `money(-0)` gives `-$0`.
  - `fileSize(-5)` gives `NaN undefined`.
  - `initials("   ")` gives an empty string, not `?`.
- For components, the proof I propose for Plan: render each new component and compare its HTML structure and class names with the old one's (the global stylesheet styles by class name, so the same classes mean the same look), plus the old app's e2e specs once pages use them.

### Is it one slice? (INVEST)

- Independent: **no**. A third of it needs RISC-8, RISC-11 and RISC-12 first.
- Negotiable: yes, how each component is written in Svelte is open.
- Valuable: yes, almost every feature card needs these parts.
- Estimable: no, as one card: four separate concerns (styles, UI components, charts, service-bound parts).
- Small: **no**. About 1,090 old lines become roughly 900 to 1,000 new ones, plus the 668-line global stylesheet if it lands here; the limit is about 400.
- Testable: yes, each part alone.

### Proposed split (the default of the question), in order

1. **Global stylesheet and icon set.** Port `src/styles.scss` (668 lines of plain CSS with six nested rules) to `src/app.css`, loaded by the root layout, and the icon component. Proof: every class and CSS variable of the old stylesheet exists in the new one, and the icon draws the same path for each of its 50 names. This is option 1 of risk RISC-17 (nobody owns the global stylesheet); choosing this split takes that option.
2. **Formatting functions and basic UI components.** Six formatting functions (relative time, money, initials, file size, flag, is-past) with the old pipe spec ported, and 11 components (page header, stat card, risk score, avatar, pagination, sort header, empty state, error state, skeleton, tabs, modal), plus click-outside, autofocus and the two animations. Proof: the ported spec, the side-by-side above at 0 differences, component tests of markup and events.
3. **Charts.** Line, bar, donut and bar list. Proof: component tests of the SVG they draw for fixed data, compared with the old output.
4. **Parts that need other cards.** Status label, country name, badge, timeline, notes, has-role, load-state, toast container and confirm dialog. Starts after RISC-8, RISC-11 and RISC-12 are merged.

Slices 1 to 3 need nothing that is not on main. RISC-15 (layout and app shell) needs slices 1 and 2.

### Decisions for a person (the question)

1. Split RISC-14 into the four cards above, in that order. Default: **yes**.
2. The parts that need other cards wait in one last card (slice 4), rather than moving into RISC-8, RISC-11 and RISC-12. Default: **one last card**: those cards keep their scope, and nothing waits on a moving target.
3. Close RISC-14 once the four cards exist; they replace it. Default: **yes**.

On "OK" the next card lead creates the four cards, linked to RISC-14 and RISC-1, the first in Ready to plan and the others in Next, in order.

### Decisions I took myself

- Asked the split question now, from Ready to plan, instead of waiting until Plan has room (Plan is at its limit of 1 with RISC-11): the answer does not need Plan's design, and asking now saves the person a wait.
- Did not install system libraries for Chromium on this machine: it is outside the card. The pipeline runs the browser tests.
- Side-by-side by function inputs, not pages: the folder has no pages (SA-3).

### Gaps

- `.prime/facts.md` on this machine still says "Reference gates: TO BE WRITTEN BY ASSESS", and it has no "Build and test" line for the new app. RISC-6's card file says its edit to `facts.md` was left uncommitted on another machine. I did not edit it here: an uncommitted edit reaches nobody else. A person should commit the reference gates and the new app's command line (above) to the programme repository, because the reviewer and verifiers read only that file.
- Build has not started. RISC-7 (the scaffold) is merged to main, so nothing blocks Build once the split is answered.

### Checkpoint

- Learned: everything above.
- Open: the split question.
- Next step: on the answer, create the child cards as the answer says, link them, leave one comment on RISC-14 listing them, and (if item 3 is yes) leave RISC-14 for the person to close.
