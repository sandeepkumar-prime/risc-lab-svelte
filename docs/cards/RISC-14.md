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

## Split answered, 2026-12-09

rajat.manik answered RISC-Q14 with all three defaults: split into four cards, a last card for the parts that need other cards, and RISC-14 replaced. Relay has no stage to close a card, so the person made **RISC-14 itself the first slice** (global stylesheet and icon set; description rewritten on the card) and RISC-19 the second (formatting functions and basic UI). The Assess section above covers the whole old folder; this card is now only the stylesheet and the icon.

## Plan, the card lead, 2026-12-09

### What this slice is

Port the old app's global stylesheet and its icon component, so later cards can build pages that look the same as the old ones. No page changes appearance apart from the placeholder home page, which picks up the old app's fonts and colours.

### What Plan found in the stylesheet

- `src/styles.scss` (668 lines, blob `10681b61` at risc-lab `cba2465`) is **plain CSS**: no Sass variables, mixins, nesting or imports, and no web fonts (the font stack falls back to system fonts). It can be copied as it is.
- It has a light theme on `:root` and a dark theme on `[data-theme='dark']`, switched by the shell (a later card) through `document.documentElement.dataset.theme`.
- **9 rules style the `app-icon` element by its tag name** (for example `.toast--error > app-icon`, `.checklist li app-icon`). In Angular that tag is the icon's host element. If the Svelte icon drew a bare `<svg>`, those 9 rules would silently stop matching.
- The old app's e2e specs do not select `app-icon` by name.

### Proposed criteria (the person's to agree; the default of the Plan question)

- AC1 `src/app.css` holds the old app's global stylesheet (`src/styles.scss` at risc-lab commit `cba2465`) unchanged: the same rules, selectors, at-rules and declarations in the same order, with nothing added or removed (comments and whitespace aside).
- AC2 The root layout loads the stylesheet once for every page, on desktop and mobile: in the built app the page body has the old light theme's background (#f4f6fb), text colour (#0f172a) and 14px font size, and setting `data-theme="dark"` on the html element switches the background and text to the dark theme's (#0a0f1e, #e6ebf5). As in the old `src/index.html`, the theme saved in the browser under `riskguard.theme` is applied before the page first paints, and the light theme when none is saved.
- AC3 An `Icon` component, exported from `#lib`, takes `name` (default `info`), `size` (default 18) and `stroke` (default 2) and draws the same markup as the old `app-icon`: an `<app-icon>` element (displayed inline-flex, not shrinking, line height 0) holding an `<svg>` with width and height `size`, viewBox `0 0 24 24`, fill none, stroke `currentColor`, `stroke-width` `stroke`, round line caps and joins, `aria-hidden="true"`, and one path with the old icon's shape for each of the 50 names; an unknown name draws the `info` icon.
- AC4 The existing tests are unchanged and pass, the new tests pass, and check, e2e type check and build pass, in the pipeline on the card's last commit.

The old app's quality checks (from `.prime/facts.md` and RISC-7): type checking, svelte-check in place of Angular's strict templates, Vitest for unit tests and Playwright for e2e are all in AC4 through the existing pipeline. **Bundle size budgets** (`angular.json`: first load at most 1.5 MB, any one component's styles at most 4 kB): not carried over here, as agreed in RISC-Q6 (with the first card that ports pages); this card ports no page. Linting and coverage thresholds: none, as in the old app.

### Design

1. **Stylesheet.** Copy `src/styles.scss` byte for byte to `src/app.css` and import it once in `src/routes/+layout.svelte` (`import '../app.css';`). Vite bundles it into the app's one CSS file. No Sass dependency is needed, because the file uses no Sass. The old `index.html`'s one-line theme script (`document.documentElement.dataset.theme = localStorage.getItem('riskguard.theme') || 'light';`) goes into the head of `src/app.html`, so the saved theme applies before the first paint, as before.
2. **Icon.** `src/lib/components/Icon.svelte`, with the 50 shapes copied from the old component. It renders an `<app-icon>` element (a valid custom-element name, which Svelte leaves alone) around the `<svg>`, so the old markup and the 9 tag rules carry over unchanged. Its own scoped style is the old host style: `display: inline-flex; flex-shrink: 0; line-height: 0`. Props through `$props()` with the old defaults. Exported from `src/lib/index.ts`.
3. **Proof that does not trust the builder.** Two files of the old app are committed as test fixtures, byte for byte: `tests/acceptance/fixtures/risc-lab-styles.scss` and `tests/acceptance/fixtures/risc-lab-icon.component.ts`. Each test first checks its fixture's git blob hash against the old app's (`10681b61c5d2c105ca5b589d08a9987f0c594069` and `c24db7af151ca070ff72ddf7d5295a62322a3b4d`), so a fixture edited to match a wrong port fails. A new `.gitattributes` line, `tests/acceptance/fixtures/** -text`, stops git converting their line endings on a Windows checkout, which would change the hash.
   - AC1, `tests/acceptance/RISC-14-AC1-global-stylesheet.test.mjs` (Node; the file name carries the card key because RISC-7 already has an `AC1-` file): strips comments and normalises whitespace in both files, then compares them rule by rule, naming the first rule that differs.
   - AC2, `e2e/styles.spec.ts` (Playwright, desktop and mobile; the mobile project today runs only `mobile.spec.ts`, so its `testMatch` in `playwright.config.ts` gains `**/styles.spec.ts`): reads the body's computed background, colour and font size on `/`, then sets `data-theme="dark"` and reads them again; counts the `:root` rules that define `--bg` in `document.styleSheets` (exactly one, so the sheet is not loaded twice); and with `riskguard.theme` set to `dark` in local storage before load (`page.addInitScript`), finds the dark background on the first load.
   - AC3, `src/lib/components/Icon.svelte.spec.ts` (Vitest browser project, where `node:fs` does not exist): loads the fixture as text with a `?raw` import (importing it as a module would pull in Angular), checks its hash with `crypto.subtle`, reads the 50 names and shapes from it, renders `Icon` for each and checks the path, every svg attribute of AC3, the defaults, the custom size and stroke, the unknown-name fallback and the computed display of `app-icon`.
   - AC4: the pipeline that is already there.

### Roadmap

1. Test design: commit the two fixtures and the AC1 to AC3 tests, open the draft pull request, and see them fail in the pipeline.
2. Copy the stylesheet to `src/app.css` and import it in the root layout (AC1, AC2 go green).
3. Write `Icon.svelte` and export it from `#lib` (AC3 goes green).
4. Run every command locally (browser tests run in the pipeline only on this machine), push, and read the pipeline.
5. Mark the pull request ready for review.

### Decisions I took myself (SA-3)

- `<app-icon>` as the icon's own element, rather than a `<span>` and rewriting 9 rules: it keeps AC1's "unchanged" true and the markup the same as the old app's, which later side-by-side checks of pages compare.
- Plain `app.css`, not `app.scss` with a Sass dependency: the file uses no Sass.
- Fixtures checked by git blob hash: the reviewer and verifiers can trust them without reading this file.

### Consequence (proposed, to be confirmed)

Proposed mark: contained. Styles and one display component in a new app; no data, security, money or other teams' code.

### Fresh reader

Archie read the design with fresh context (2026-12-09). Five findings, all resolved above:

1. The mobile project ran only `mobile.spec.ts`, so AC2 would have run on desktop only. Resolved: the mobile `testMatch` gains `**/styles.spec.ts`.
2. AC3 left out `fill="none"`, `stroke="currentColor"` and the round caps and joins; without `fill="none"` icons draw as filled blobs and AC3 would still pass. Resolved: added to the proposed AC3 and to its test.
3. The fixtures' hash check would fail on a Windows checkout that converts line endings. Resolved: `.gitattributes` marks the fixtures `-text`.
4. The AC3 test runs in a browser, so it cannot read the fixture with `node:fs`. Resolved: a `?raw` import and `crypto.subtle`.
5. The old app's theme-before-first-paint script in `index.html` had no owner. Resolved: this card ports it (one line in `src/app.html`) and AC2 checks it.

Also taken: the new acceptance test file is named `RISC-14-AC1-...` to avoid a clash with RISC-7's `AC1-` file. Archie confirmed in a scratch build that the copied stylesheet builds cleanly, svelte-check accepts `<app-icon>`, minification does not affect AC1 or AC2, and the icon's scoped style does not override the old `.checklist li app-icon` rule.

### Answer and close of Plan, the card lead, 2026-12-09

rajat.manik answered RISC-Q17 on 2026-12-09, taking both defaults: AC1 to AC4 as written above, copied word for word onto the card's description.

Consequence: contained (styles and one display component in a new app; no data, security, money or other teams' code)

## Test design, the card lead, 2026-12-09

Tests committed on their own at `dceb6ff`, before any build. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/4 (linked on the card).

| Criterion | Test | Where it runs |
|---|---|---|
| AC1 | `tests/acceptance/RISC-14-AC1-global-stylesheet.test.mjs`: "AC1 the fixture is the old stylesheet, byte for byte", "AC1 src/app.css holds the old global stylesheet unchanged, rule by rule" | pipeline step "Acceptance checks" (Node) |
| AC2 | `e2e/styles.spec.ts`: six tests named "AC2 ...": light theme, switch to dark, loaded once, saved dark theme set before the app's scripts run (all JavaScript blocked), saved dark theme looks dark, no saved theme gives light | pipeline step "E2E tests", desktop and mobile projects |
| AC3 | `src/lib/components/Icon.svelte.spec.ts`: six tests named "AC3 ...": fixture hash and 50 names, each name's shape, unknown name, defaults and every svg attribute, size and stroke, the host element's display | pipeline step "Unit tests" (Vitest browser project) |
| AC4 | observed, not a test: the pipeline on the last commit, and `git diff main -- e2e/home.spec.ts e2e/mobile.spec.ts src/routes/*.spec.ts tests/acceptance/AC*.mjs tests/build` empty (existing tests unchanged) | the pipeline, the diff |

Supporting changes in the same commit: the two fixtures (byte copies of the old files), `.gitattributes` (fixtures never get line-ending conversion), and the mobile project's `testMatch` in `playwright.config.ts` widened to run `styles.spec.ts` too. No existing test file is changed (SA-2).

Decisions I took (SA-3):

- "Before the first paint" is tested by blocking every JavaScript file: the theme must then come from the page's own HTML, as in the old `index.html`. The look of the dark theme is tested separately with scripts on, because a single-page SvelteKit app only adds its CSS once its scripts run.
- AC1 compares after removing comments and collapsing whitespace, as the criterion allows, and names the first rule that differs.

### Sensitivity check Build must run

All the new tests test new behaviour, so the red run is the first proof. After the build is green, Build plants each fault on a scratch copy, and the named test must then fail:

1. Delete one rule from `src/app.css` (for example `.badge--warning`): "AC1 ... rule by rule" fails.
2. Remove `import '../app.css'` from `src/routes/+layout.svelte`: "AC2 the body has the old light theme" fails.
3. Remove the theme script from `src/app.html`: "AC2 a saved dark theme is applied before the app starts" fails.
4. Change one character of one icon's shape in `Icon.svelte`: "AC3 draws the old shape for each of the 50 names" fails.
5. Drop `fill="none"` from the svg: "AC3 defaults ..." fails.

### Red run

Pipeline on `dceb6ff`, [run 48277204789](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48277204789): **failed, as it should**. Acceptance checks 18 of 19: "AC1 src/app.css holds the old global stylesheet unchanged, rule by rule" fails (`src/app.css` does not exist); the fixture check and RISC-7's 17 checks pass.

Gap: the pipeline is one job that stops at the first failing step, so the AC2 (e2e) and AC3 (unit) steps were skipped in this run, not seen failing. Locally on that commit, `npm run check` fails because `Icon` is not exported from `#lib` (the AC3 test file cannot even compile), and the e2e type check passes. Build closes the gap: it runs the five planted faults above in the pipeline's own commands, so each AC2 and AC3 test is seen failing before the card leaves Build.

## Build, the card lead, 2026-12-09

RISC-7 (the scaffold) was merged to main before Build started (pull request 2, merged).

Commits, one per roadmap step:

- `d644932` step 2: `src/app.css` is a byte copy of the old `src/styles.scss`; `src/routes/+layout.svelte` imports it; `src/app.html` carries the old one-line theme script before `%sveltekit.head%`.
- `99268c1` step 3: `src/lib/components/Icon.svelte` (the 50 old shapes, unchanged, inside an `<app-icon>` element with the old host style) and its export from `src/lib/index.ts`.

No acceptance test and no existing test was changed: `git diff dceb6ff -- e2e tests src/lib/components/Icon.svelte.spec.ts playwright.config.ts` is empty.

### Pipeline

- `99268c1`, [run 48277883254](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48277883254): **passed**, every step. Acceptance checks 19 of 19, build output 1 of 1, unit 8 of 8 (RISC-7's 2 and the 6 AC3 tests), e2e 15 of 15 (RISC-7's 3 and the 6 AC2 tests on desktop and on mobile).
- The failed run on `87997f4` (run 48277393972), which a person asked about: that commit came before the build (Test design's notes only), so `src/app.css` did not exist and "AC1 ... rule by rule" failed, as planned. Its annotations add only two warnings outside this card: GitHub is forcing `actions/checkout@v4` and `actions/upload-artifact@v4` from Node 20 onto Node 24, and there was no Playwright report to upload because the e2e step was skipped. Nothing to fix on this card; the next run passed.
- The final commit's run is linked under "Final commit" below.

### Sensitivity check

Each fault planted in a scratch copy with `prime-sensitivity` (the repository untouched); the browser tests ran in Playwright's own image, `mcr.microsoft.com/playwright:v1.65.2-noble`, through `docs/cards/RISC-14-in-playwright-image.sh`, because this machine lacks Chromium's system libraries. Each copy passed before the fault (faults 3 and 5 reuse the passing baselines of 2 and 4, run in the same image on the same commit). Records: `.prime/tmp/RISC-14/sens-1.json` to `sens-5.json` in the programme folder.

| Fault | Test that must fail | Verdict |
|---|---|---|
| 1 Delete `.badge--warning` from `src/app.css` | AC1 src/app.css holds the old global stylesheet unchanged, rule by rule | KILLED |
| 2 Remove `import '../app.css'` from the root layout | AC2 the body has the old light theme (desktop) | KILLED |
| 3 Remove the theme line from `src/app.html` | AC2 a saved dark theme is applied before the app starts (mobile) | KILLED |
| 4 Change one character of the `bell` shape | AC3 draws the old shape for each of the 50 names | KILLED |
| 5 Drop `fill="none"` from the svg | AC3 defaults: name info, size 18, stroke 2, with the old svg attributes | KILLED |

This also closes Test design's gap: every AC2 and AC3 test file has now been seen failing.

### Decisions I took (SA-3)

- Ran browser tests in Playwright's container image rather than installing system libraries on the person's machine.
- `Icon.svelte` keeps `ICONS` in a module script, so the table is built once, not per icon drawn.

### Final commit

- `adee43f`, [run 48278890294](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48278890294): **passed**. Acceptance 19 of 19, build output 1 of 1, unit 8 of 8, e2e 15 of 15, with no retries. This commit only adds these notes; the run on the commit that adds them is linked on the card and on the pull request, because a file cannot link the run of its own commit.
- AC4 (observed): the run above, and `git diff main -- e2e/home.spec.ts e2e/mobile.spec.ts src/routes/layout.spec.ts src/routes/page.svelte.spec.ts tests/build tests/acceptance/AC*.mjs tests/acceptance/files.mjs` is empty.

## Build again after the blind review, Engie (card lead), 2026-12-09

The blind review sent the card back with one finding: "AC1 src/app.css holds the old global stylesheet unchanged, rule by rule" strips the space before `:`, so `a :hover` (a hovered descendant of a link) passes as `a:hover` (a hovered link). AC1 asks for the same selectors, so the finding stands.

What I did: commit `1eb6039` adds `tests/acceptance/RISC-14-AC1-selectors.test.mjs` beside the AC1 test, which stays unchanged (SA-2; Build's exit says the acceptance tests stay unchanged). It normalises selectors, at-rule preludes and declarations separately: in a selector the space before `:`, `.`, `#` or `[` is a descendant combinator and counts; whitespace that means nothing in CSS (around `,` `>` `{` `}` `;`, inside parentheses, around a declaration's `:`) is still set aside, as AC1 allows. Two tests: "AC1 the normaliser tells a descendant pseudo-class from a compound one" (the normaliser itself, on small examples) and "AC1 src/app.css has the old selectors, at-rules and declarations, descendant spaces kept". It runs in the pipeline's "Acceptance checks" step. `src/app.css` is unchanged: it is still a byte copy of the old stylesheet.

### Sensitivity check for the new test

Faults planted in scratch copies (`/tmp/claude-0/s/063988685333/scratchpad/sens-ac1.sh`, log beside it); the repository untouched. The unplanted copy passes all four AC1 tests.

| Fault in `src/app.css` | Old rule-by-rule test | New selector test |
|---|---|---|
| line 80 `a:hover` to `a :hover` (the reviewer's) | passes (the gap) | KILLED |
| line 114 `.btn--primary:hover` to `.btn--primary :hover` | passes | KILLED |
| line 114 `:hover:not(` to `:hover :not(` | passes | KILLED |
| line 112 `.btn:focus-visible` to `.btn :focus-visible` | passes | KILLED |

### Decision I took (SA-3)

- Added a test rather than editing the AC1 test, so the test the person's criteria were checked against at Test design stays as it was, and the gap is closed beside it. A reviewer or verifier who prefers the gap fixed in the original file can say so; the criterion itself is unchanged.

### Final commit

The pipeline run on the commit that adds this section is linked on the card and on the pull request (a file cannot link the run of its own commit).

## Verify, Verify, 2026-12-09

Source-blind check of pull request #4 at `51f87b7` (main `a2a0995` merged in). Briefed only from the card's criteria, the person's answers (RISC-Q14, RISC-Q17), `.prime/facts.md`, the build files, README and the pipeline. I did not read the change, this file's other sections, the builder's comments or scratch. My scratch: the programme's `.prime/tmp/RISC-14-tess/`. One verifier (consequence "contained", RISC-Q17).

Verdict: every criterion holds. Offered for acceptance.

### Criteria

| AC | Tests (pipeline names) | Pipeline run on `51f87b7` | Own check | Result |
|---|---|---|---|---|
| AC1 | `AC1 the fixture is the old stylesheet, byte for byte`, `AC1 src/app.css holds the old global stylesheet unchanged, rule by rule`, `AC1 src/app.css has the old selectors, at-rules and declarations, descendant spaces kept` | [48290357844](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48290357844), Acceptance checks green | `src/app.css` against risc-lab `cba2465` `src/styles.scss`, parsed with postcss: 2,314 at-rules, rules and declarations each side, same order, 0 differences | holds |
| AC2 | `e2e/styles.spec.ts`: 6 `AC2 ...` tests, desktop and mobile (12 runs) | same run, E2E tests 15 passed | Side-by-side on the built apps (below) | holds |
| AC3 | `Icon.svelte.spec.ts`: 6 `AC3 ...` tests | same run, Unit tests 374 passed | My own 59-case browser spec over the 50 names from the old `icon.component.ts`, 5 unknown names, defaults, size/stroke, host styles, re-render: 59 passed | holds |
| AC4 | the whole pipeline | same run: Check, Type check e2e, Build, Unit (374), E2E (15) all green | No existing test file changed between main and head; `playwright.config.ts` only adds `styles.spec.ts` to the mobile project | holds |

Red run: [48277204789](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48277204789) on `dceb6ff` (and 48277393972 on `87997f4`): `AC1 src/app.css holds the old global stylesheet unchanged, rule by rule` failed ("src/app.css exists"). That run stops at the acceptance step, so the AC2 and AC3 tests were never shown red in the pipeline; my mutants below show each of them failing.

### Side by side (old build of risc-lab `cba2465`, Node 18, against this build), Chromium in `playwright:v1.65.2-noble`

- Body and theme, 2 environments (desktop 1280x800, Pixel 7) x 6 saved values (none, `dark`, `light`, empty, `garbage`, `DARK`) x 3 routes (`/`, `/alerts`, `/cases/123?x=1`): `data-theme`, body background, colour, font size (14px), font family, line height, margin, and setting `data-theme="dark"` (#0a0f1e, #e6ebf5) identical in all 36 pairs. Odd saved values behave as before (`garbage` and `DARK` are copied to `data-theme` and show the light theme).
- Differences found, neither needing a category:
  - The old build inlines part of the stylesheet into `index.html` and loads the full file late (2 stylesheets with the theme variables); the new loads it once (1), as AC2 asks.
  - With `dark` saved, the old app's first frame still paints the light background (its inlined part lacks the dark rule), then switches; the new paints dark from the first frame. AC2 asks for this ("applied before the page first paints").
- The built stylesheet: Vite's minifier rewrites spellings that the old Angular build kept (`#ffffff` to `#fff`, `rgba(...)` to 8-digit hex, `transparent` to `#0000`, `(max-width: N)` to `(width <= N)`, two identical neighbouring rules merged, declarations reordered within a rule, `--lightningcss-light/dark` helper variables added beside `color-scheme`). Compared rule by rule after the browser parses both: same 521 rules, same longhand values except these equivalent spellings (alpha rounded to the same 8 bits). The source file itself is unchanged (AC1).

### Sensitivity (my own mutants, `bin/prime-sensitivity` on fresh copies; records in `sens/`)

All 14 killed: background colour `#f4f6fb` changed and one declaration dropped in `app.css` (AC1 tests); root layout import undone, `app.html` theme script undone, dark background changed (AC2 e2e tests, desktop and mobile); moon path changed, default size 18 to 16, default stroke 2 to 1, unknown-name fallback broken, `line-height: 0`, `flex-shrink: 0` and `inline-flex` changed, `aria-hidden` renamed, `#lib` export undone (AC3 tests).

### Observation (not a finding)

Names that are properties of every JavaScript object (`toString`, `constructor`, `__proto__`) draw a broken path rather than the `info` icon. The old `app-icon` does exactly the same, so the new one keeps old behaviour; literally read, AC3's "an unknown name draws the info icon" would not cover these. No page passes such a name. A person may want it noted for the card that ports pages.

Note line: my brief carried none.

Unusual: pull request #4 was merged to main by sandeepkumar-prime at 11:28 UTC, while this check ran, as merge commit `9ac1056`; the merged head is `51f87b7`, the commit verified here. The pipeline on main after the merge passed ([48291738521](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48291738521)). This section is on the card branch only (commit after the merge); no pipeline ran on it, and it changes no code.
