# RISC-60: Rules, detection rules list and editor

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-22

### In one paragraph

`prime:change-readiness` says **mitigate first** (nothing tests the placeholder pages today); the mitigation is this
card's own Test design, so I propose to proceed (Plan question, item 1). One slice: replace the `/rules` and
`/rules/[id]` placeholders with the reference's rule library (KPIs, table, enable/disable with confirmation) and
rule editor (thresholds, severity, description, backtest, publish, discard, leave guard, "View alerts"). Fifteen
reference e2e specs need it (rules.spec.ts's eleven, the two `/rules` smoke rows, the two `/rules` phone rows); all
fifteen pass on the reference (RISC-6 baseline) and all fifteen fail on main today. Every building block is on main
(mock `/api/rules` routes, models, components, global CSS, route guard, `confirm`, `confirmLeave`), so the change is
two pages, a pure helper, a rules service and a Playwright project. About 400 lines.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit with Svelte 5, branch `card/RISC-60` from main `edc88bd`.
- Reference (read only): `risc-lab` `cba2465`, `src/app/features/rules/`: `rule-list.component.ts` (111 lines,
  inline template), `rule-editor.component.{ts,html}` (132 + 94), `rules.module.ts` (18: `''` list, `:id` editor
  with `PendingChangesGuard` and title `Rule`); `core/services/compliance.service.ts` `RuleService` (list, get,
  save = `PUT /api/rules/:id`, backtest = `POST /api/rules/:id/backtest` with `{ params, days }`). The `/rules`
  area's RoleGuard (compliance_officer, admin) is in `app-routing.module.ts`.

### Baseline (before the change)

- Pipeline on main `edc88bd`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50952902031,
  success: acceptance (node) 182 + build 2, unit (Vitest) 2385 in 126 files, e2e 116 + 85 + 16 + 19 + 15 (the five
  Playwright configs of `npm run test:e2e`).
- The fifteen reference specs this card owns, run against main in a scratch config (`pw.r60.config.ts` with
  `e2e/rules.spec.ts` copied byte-identical, both scratch only and deleted; log
  `.prime/tmp/RISC-60/logs/sbs-main.log` in the programme folder): **0 of 15 pass**.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs). The
pipeline (`.github/workflows/ci.yml`) runs them in that order. Node 24 (`.nvmrc`).

### Change map

- Lands in:
  - `src/routes/(app)/rules/+page.svelte`: the rule library (replaces the placeholder). Heading "Detection rules",
    the reference's subtitle, four stat cards (Active rules `enabled / total`; Alerts (30 days) sum; Avg.
    false-positive rate = rounded mean over rules with alerts, red above 60 else green; Noisiest rule = highest FP
    rate among rules with alerts, `–` when none), the table (link to `r.id`, scenario and severity badges, FP bar
    red > 70, amber > 45, else green, `v<version>` with relative time and author, `.is-muted` when disabled), the
    switch (`aria-label "Enable <code>"`, disabled while its save runs or for a non-editor). Enabling saves at
    once; disabling asks `confirm.ask` ("Disable <code>?", the regulators message, "Disable rule", danger) and a
    cancel puts the switch back on. Success toasts "Rule enabled"/"Rule disabled", "<code> saved as v<n>"; a failed
    save puts the switch back. Load error: `ErrorState` with retry; loading: `Skeleton` 8 rows.
  - `src/routes/(app)/rules/[id]/+page.svelte`: the editor (replaces the placeholder). Header `<code> · <name>`,
    subtitle `Version n · last changed <relative> by <user>`, crumbs Detection rules / code, Enabled/Disabled badge,
    "View alerts" (`/alerts?q=<code>`), Discard and "Publish v<n+1>" (both need a dirty form; Publish also a valid
    one). Thresholds: range and number input per param (range step 100 when the span is over 1000, else 1),
    "Range min–max unit", "Must be between min and max." when out of range, the "Current x → proposed y" chip when
    changed and valid. Definition: severity segmented radios, description (required, at most 400). Backtest: lookback
    30/60/90/180 (default 90, not part of the form), "Run backtest" runs current and proposed together, then the
    comparison table with deltas (`±0`, `+n`, `-n`), "<n> transactions evaluated.", sample alerts linking to
    `/customers/<id>`; failure toasts "Backtest failed". Publish saves severity, description and proposed params,
    reloads the form from the saved rule and toasts "Rule published", "<code> is now v<n>". Leave guard:
    `confirmLeave(() => dirty)`. Reload when the `id` parameter changes (the reference's `switchMap` on the route).
    Load error: `ErrorState` "Could not load rule".
  - `src/routes/(app)/rules/[id]/rule-editor.ts` (new) and possibly `rules/rule-list.ts`: the rules as pure
    functions, as `case-list.ts` and `case-create.ts` do (KPIs, FP colour, delta, range step, param validity,
    proposed params, changed).
  - `src/lib/core/services/rules.ts` (new): `list`, `get`, `save`, `backtest` over RISC-11's `api`, the
    reference's requests one for one.
  - `e2e/rules.spec.ts` (new, byte-identical copy of the reference's).
  - `playwright.pages.config.ts`: a `ruleSpecs` list and `rules-desktop` / `rules-phone` projects, as RISC-47 to
    -56 did (earlier lists and the `test:e2e` script are pinned by their cards' acceptance tests, so this card adds
    and changes none). `playwright.config.ts` `deferredSpecs` (pinned by RISC-15's tests): unchanged; the desktop
    project's `testIgnore` gets `rules.spec.ts` only if the pinning tests allow it (Plan checks).
- Uses, on main: `requireRole(AREA_ROLES.rules)` (`rules/+layout.ts`, on main), `confirm`, `confirmLeave`,
  `toast`, `relativeTime`, `statusLabel`, `money`; components `PageHeader` (crumbs, `badge` snippet), `StatCard`,
  `Badge` (`kind`, `dot`, `toneOverride`, `label`), `ErrorState`, `EmptyState`, `Skeleton`, `Icon`; global CSS
  `.switch`, `.param*`, `.factor-bar`, `.segmented`, `.input-suffix`, `.rule-desc`, `.banner--info`, `.grid--2-1`
  (all in `src/app.css`, RISC-14).
- Mock back end (main, `src/lib/core/mock/mock-api.ts` lines 806 on): `GET /api/rules`, `GET /api/rules/:id`,
  `PUT /api/rules/:id` (role check, range check, version + 1, `updatedBy`, audit `RULE_UPDATED`), `POST
  /api/rules/:id/backtest` (`evaluateRule`, `rule-engine.ts`). Ported and unit-tested by earlier cards
  (`mock-api.compliance.spec.ts`); this card changes nothing there.
- Entry points: the sidebar's "Detection rules" link (compliance officer, admin; `nav.ts`), a typed or bookmarked
  address (sign-in returns to it, RISC-11), the dashboard's "Top rules" links (RISC-55, in review). What runs it:
  the static build under `vite preview` (pipeline) or any static host; no job or scheduler. A save writes the rule
  into the mock database in `localStorage` (and an audit entry); a failure leaves the page as it was (the error
  toast is `api`'s, RISC-11); a rejected token sends the person to `/login?expired=1`. An analyst or investigator is
  refused by the route guard before the page loads (shell-navigation specs, passing on main).

### The old app's gates

Already in `.prime/facts.md` (RISC-27). The reference has no unit spec for the rules components or `RuleService`;
their behaviour is pinned by `e2e/rules.spec.ts`, the `/rules` and `/rules/R001` smoke and phone rows, and the mock
API's unit specs (already ported).

### Side-by-side

The reference's own e2e specs, run as black boxes against both apps:

| Specs (reference file) | Reference (RISC-6 baseline, `docs/cards/RISC-6-e2e-baseline.txt`) | Target main `edc88bd` |
|---|---|---|
| Detection rule library, 3 (`rules.spec.ts`) | pass | fail |
| Rule editor, 8 (`rules.spec.ts`) | pass | fail |
| Smoke `/rules`, `/rules/R001` (`resilience.spec.ts`) | pass | fail |
| Mobile layout `/rules`, `/rules/R001` (`mobile.spec.ts`) | pass | fail |

Fifteen inputs, fifteen differences, one group: the placeholder page has none of the content (example: "lists all
ten rules" finds no "Detection rules" level-1 heading with the table; the editor specs time out waiting for a
spinbutton). Already passing on main and to stay so: shell-navigation's analyst `/rules` and investigator
`/rules/R001` redirects. Not this card's: dashboard's "officers as links to the rule editor" (RISC-55, only the URL)
and shell-navigation's "every sidebar link opens its page" (deferred until every page exists).

### Other repositories

Only the reference, read only; nothing in it changes. Inside the target, three other open cards also add to
`playwright.pages.config.ts` (RISC-55, -57, -58): additive lists, so a merge conflict there is likely and
mechanical. No shared contract changes: the mock API and models are untouched.

### Change readiness

`prime:change-readiness --intent` (card in `~/.readiness/risc-lab-svelte/changes/Port-the-detection-rules-list-and-ru-2026-12-22.md`):
**mitigate first**, reason "nothing would notice a break: no test imports the touched code". True of the two
placeholders today. The mitigation is the card's own Test design: the fifteen reference specs byte-identical plus
unit tests on the pure helpers, committed and seen failing in the pipeline before any build. No codebase assessment
of the target exists (Pim's is of the reference), so no area opinion. Plan question item 1.

### INVEST and slice (`prime:slicing`)

One outcome a person accepts on its own: compliance officers can review, enable, tune, backtest and publish
detection rules. The list and the editor share one service and one spec file and the list links into the editor;
apart, neither is accepted alone. About 400 lines, within the slice limit (`facts.md`); a five-step roadmap fits.
No separate card. Cost: sibling page cards spent $24 to $29 (RISC-51, -52, -56); estimate about $30, within $40.

### Decisions a person will need (Plan), each with my proposed default

1. Change readiness said mitigate first. Default: proceed; the mitigation is this card's failing-first tests.
2. "Unsaved changes" in the editor. The reference uses Angular's `dirty`: any edit enables Publish and Discard and
   arms the leave guard until a reset or publish, even when the value is typed back. Default: keep that meaning.
3. The read-only banner and disabled switches for non-editors cannot be reached (the route guard admits only the
   same two roles). Default: port them as they are.
4. Publishing asks no confirmation in the reference (the spec tolerates a dialog). Default: none, as the reference.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-22

### In one paragraph

Port the two old components as RISC-51, -52 and -56 ported theirs: the rules as pure functions beside each page,
the pages as thin markup over them, a `rules` service over RISC-11's `api`, and the onboarding / case-create
pattern for `dirty` and `confirmLeave`. The reference's fifteen specs then run unchanged in projects of their own.

### Design

- `src/lib/core/services/rules.ts`: `list()` `GET /api/rules`; `get(id)` `GET /api/rules/<id>`; `save(id, patch)`
  `PUT /api/rules/<id>` with the patch as given; `backtest(id, params, days)` `POST /api/rules/<id>/backtest`
  with `{ params, days }`. One request each, as the old `RuleService`.
- `src/routes/(app)/rules/rule-list.ts`, from `rule-list.component.ts`: `enabledCount`, `totalAlerts`, `avgFp`
  (rules with `alertsLast30` truthy; `Math.round` of the mean; 0 when none), `avgFpTone` (red when above 60, else
  green), `noisiest` (rules with alerts, highest `falsePositiveRate`, first on a tie in list order, as a stable
  sort; `undefined` when none: value `–`, hint empty, else hint `<n>% false positives`), `fpColour` (`#ef4444`
  above 70, `#f59e0b` above 45, else `#10b981`), `toggleToast(enabled, saved)` (`Rule enabled` / `Rule disabled`,
  `<code> saved as v<version>`), and the disable prompt's options (title `Disable <code>?`, the regulators message,
  `Disable rule`, danger).
- `src/routes/(app)/rules/+page.svelte`: the old template and classes. Loads on mount; `ErrorState` (message from
  `errorMessage`, retry reloads) or `Skeleton` 8 rows (class `pad`) until loaded. `canEdit` = `auth.hasRole(
  'compliance_officer', 'admin')`. The switch: `checked={r.enabled}`, disabled when `!canEdit || busyId === r.id`;
  on change read `input.checked`. Enabling saves at once; disabling awaits `confirm.ask(...)`, and a cancel sets
  `input.checked = true` and sends nothing. On success the row is replaced by the saved rule and the toast shows;
  on failure `input.checked` goes back and `busyId` clears (the error toast is `api`'s). The title row keeps
  "Only compliance officers and admins can change rules" for a non-editor. Document title stays
  `Detection rules · RiskGuard`.
- `src/routes/(app)/rules/[id]/rule-editor.ts`, from `rule-editor.component.ts`: `paramError(p, value)` (required:
  empty or not a number is invalid; else `value < min` or `value > max`, Angular's `min`/`max` validators),
  `changed(p, value)` (`Number(value) !== p.value`), `proposed(rule, values)` (each param with `value:
  Number(values[i])`), `delta(a, b)` (`±0`, `+n`, `-n`), `rangeStep(p)` (100 when `max - min > 1000`, else 1),
  `descriptionError(d)` (required: empty string; at most 400), `LOOKBACKS` `[30, 60, 90, 180]`, default 90,
  `formFrom(rule)` (severity, description, the param values).
- `src/routes/(app)/rules/[id]/+page.svelte`: the old template and classes. Loads `rules.get(page.params.id)` on
  mount and again whenever `id` changes (newest answer wins, as `switchMap`); an error shows `ErrorState` "Could not
  load rule" with the message and no retry; `Skeleton` 10 rows while loading. A loaded rule resets the form
  (`formFrom`), clears the backtest, `dirty = false` and `descriptionTouched = false`. Header, subtitle (`Version n
  · last changed <relativeTime> by <user>`), crumbs, the Enabled/Disabled badge (`toneOverride` success / neutral),
  "View alerts" `href="/alerts?q=<code>"`. For an editor: Discard (disabled `!dirty || saving`) and `Publish
  v<n+1>` (disabled `!dirty || invalid || saving`). For a non-editor: the read-only banner and every input
  disabled (as `form.disable()`, which also keeps `dirty` false and `invalid` false). Thresholds: per param the
  label `for="p-<key>"`, `Range <min>–<max> <unit>` (en-US grouping, the `number` pipe), a range input and a number
  input bound to the same value (`aria-label` on the range), the error `Must be between <min> and <max>.` while
  invalid, the chip `Current <value> → proposed <new>` while changed and valid. Definition: the four severity
  radios (`segmented`, `statusLabel`) and the description with its message once touched (blurred) and invalid.
  `dirty` is set by any input or change event in the form (the onboarding pattern), never by a load or Discard, and
  unset only by Discard and a load (a publish reloads). The lookback select is outside the form and sets nothing.
  Run backtest (disabled while running or any param invalid): both requests together (`Promise.all`), the
  skeleton meanwhile, then the table (`text-danger` / `text-success` on the alerts delta), `<n> transactions
  evaluated.`, the sample list or its empty state; a failure toasts error `Backtest failed` with `errorMessage`.
  The result stays until Discard, a publish or a load, as the old one did. Publish: if invalid, mark the
  description touched and send nothing; else `saving`, `rules.save(id, { severity, description, params:
  proposed })`, then load the saved rule and toast success `Rule published`, `<code> is now v<version>`; a failure
  clears `saving`. Leave guard: `confirmLeave(() => dirty)`. Document title exactly `Rule`, as the reference and main have it (pinned by `e2e/risc-15-routes.spec.ts:38`).
- `e2e/rules.spec.ts`: byte-identical copy of the reference's.
- `playwright.config.ts`: the desktop project's `testIgnore` gets `**/rules.spec.ts`, as RISC-53 and -56 did for
  theirs (RISC-15's test reads the list and lets it grow). The `deferredSpecs` list stays as it is (pinned).
- `playwright.pages.config.ts`: `ruleSpecs` (the eleven `rules.spec.ts` titles, the `/rules` and `/rules/R001`
  smoke rows and phone rows, each anchored with `$` so `/rules` does not select `/rules/R001`) and two projects,
  `rules-desktop` (`rules.spec.ts`, `resilience.spec.ts`) and `rules-phone` (`ref-mobile.spec.ts`), each with
  `ruleSpecs` as its grep. Names collide with no pinned project.

### Roadmap (also the card's tasks)

1. Acceptance tests, one per criterion, committed first and failing (Test design).
2. `rules.ts` service and `rule-list.ts`; the library page with the switch and its confirmation.
3. `rule-editor.ts`; the editor: thresholds, definition, Discard, Publish, the leave guard.
4. The backtest panel; the e2e projects; AC1 and AC2 pass.
5. Full pipeline green; sensitivity check (break one rule, see a test fail); move to Ready for review.

### Known differences (the person's to categorise)

None found. The promise-based `confirm` is RISC-12's agreed difference. Every behaviour above is the old one,
including the ones a person might question (proposed to keep, no difference): an edit typed back to the saved value
still counts as unsaved; a backtest result stays on screen after a threshold changes; publishing asks no
confirmation; the read-only banner and disabled inputs are kept though the route guard admits only editors.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1 The old app's eleven detection-rule end-to-end tests (`e2e/rules.spec.ts`, copied byte-identical from
  risc-lab `cba2465`) pass on the new app: the three "Detection rule library" and the eight "Rule editor" tests.
- AC2 The old app's `/rules` and `/rules/R001` smoke rows (`resilience.spec.ts`) and phone-layout tests
  (`mobile.spec.ts`) pass unchanged.
- AC3 The rule library's rules give the old code's results for the same rules: the four summary figures and their
  tones, the false-positive bar's colour, enabling saves at once, disabling asks first and sends nothing on Cancel,
  a failed save puts the switch back, and the toasts' text. Shown by unit or component tests written from the old
  code.
- AC4 The rule editor sends the old component's requests and follows its rules: Publish sends severity,
  description and every threshold at its proposed value; Run backtest sends current and proposed thresholds with
  the chosen lookback (30, 60, 90 or 180 days, 90 by default); a threshold outside its range or empty shows "Must
  be between <min> and <max>." and blocks Publish and Run backtest; the description is required and at most 400
  characters; Publish and Discard need an edit; Discard restores the saved rule and clears the backtest; leaving
  after an edit asks "Discard unsaved changes?", and a lookback change is not an edit; the deltas, the "Current →
  proposed" chip and the slider step are the old ones; a failed backtest toasts "Backtest failed". Shown by unit or
  component tests written from the old code.
- AC5 Reference gates: `npm run check` (strict TypeScript) and the component style budget
  (`tests/build/RISC-11-AC7-component-styles.test.mjs`) pass. Lint and coverage threshold: not carried over, the
  old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final
  commit.

**Reference gates** (`.prime/facts.md`): type checking (reference `tsconfig.json`, strict, `strictTemplates`):
AC5 through `npm run check`, and `npm run typecheck:e2e` in AC6's pipeline. Unit and e2e runners as RISC-7 set them
(Vitest; `playwright.config.ts`, `playwright.pages.config.ts`): AC1 to AC6. Build budgets (reference
`angular.json`): AC5 and AC6. Linting and coverage thresholds: none in the reference, none here.

Consequence (proposed): contained, two pages over the in-browser mock back end; their writes stay in the browser;
no file matches the consequence paths.

### Decisions I took (SA-3)

- The rules live in `rule-list.ts` and `rule-editor.ts` as pure functions, so AC3 and AC4 are mostly unit tests.
- The editor's `dirty` follows the onboarding / case-create pattern the person accepted (any edit, unset by Discard
  or a load), which is Angular's `dirty`.
- The specs get their own projects and grep, because earlier cards' acceptance tests pin the other lists and the
  `test:e2e` script.
- Change readiness's "mitigate first" is answered by Test design (AC1 to AC4 failing first); asked as item 2 of
  Plan's question (it was item 1 of Assess's list).
- On a change of `id` the editor keeps the old behaviour (fresh reader, finding 10): no known difference.

### Fresh reader (exit criterion)

Archie (fresh context, started by the card lead) read the design and criteria against the old code (risc-lab
`cba2465`); thirteen findings, all resolved here. The design above is read with these additions, which take
precedence where they differ:
1. Editor document title is exactly `Rule` (old `rules.module.ts:14`; pinned `e2e/risc-15-routes.spec.ts:38`).
   Fixed in the design.
2. Every number in the editor uses the `number` pipe (en-US grouping, at most 3 decimals): the Range line, "Must be
   between 1,000 and 100,000.", both values of the chip "Current 10,000 → proposed 1,000", "<n> transactions
   evaluated." Reuse `ruleNumber` (`src/routes/(app)/alerts/[id]/alert-detail.ts:94`), moved to `format.ts` if
   shared. AC4 names the grouping.
3. Backtest panel, all as old `html:61-90`: the select `aria-label="Lookback period"` with options "Last <d> days";
   before a run the empty state "No backtest yet" (icon activity, "Adjust thresholds, then run a backtest to see the
   alert volume impact before publishing."); the button reads "Running…" while running; the `%` on the
   false-positive row; the h3 "Sample alerts (proposed)"; the sample list's empty state "No alerts" ("The proposed
   thresholds would not fire in this period."); each sample `money` amount and "<count> txns".
4. The description message is "A description of up to 400 characters is required." (old `html:52`); in AC4.
5. Backtest "current" is the loaded rule's saved params, "proposed" is `proposed(rule, values)`, both full
   `RuleParam` objects, with the lookback as `days` (old `ts:88-94`); in AC4.
6. Stat cards: shown only once rules are loaded; icons and tones sliders/blue, bell/amber, activity/(red above 60
   else green), alert/violet; the average card's hint "Closed as false positive" (old `rule-list.component.ts:14-18`).
7. The switch saves `PUT /api/rules/<id>` with `{ enabled }` and nothing else (old `ts:94`); in AC3.
8. For a non-editor: the switch label gets `title="Only compliance officers and admins can change rules"` and class
   `is-disabled` (not a "title row"); the editor's banner reads "Read-only. Only compliance officers and
   administrators can change detection logic." (old `html:14`).
9. The editor's load error draws `ErrorState` "Could not load rule" with its always-present "Try again" button and
   no `onretry` (the old one bound nothing); no reload is wired.
10. On a change of `id` the old behaviour is kept: the skeleton shows only while no rule has loaded; the previous
    rule stays on screen until the new one arrives; `error` is set on a failure and never cleared (old `ts:36-48`,
    `:124`). Kept, so no known difference.
11. AC4 says "any edit, even one typed back to the saved value" (Angular `dirty`).
12. Item numbering fixed in "Decisions I took".
13. Editor fields as old `html:24-46`: the number input `id="p-<key>"` (for `getByLabel`), `min`/`max` on both
    inputs, severity option class `is-active` when selected, the form `novalidate`.
Checked with no finding: the service, the list rules, the switch, the editor rules, the leave guard, the mock API,
every pinned acceptance test against the config changes, the smoke and phone rows, AC1, AC2, AC5 and AC6.

### Proposed criteria, after the fresh reader (these replace the AC3 and AC4 above; AC1, AC2, AC5, AC6 unchanged)

- AC3 The rule library's rules give the old code's results for the same rules: the four summary figures, their
  hints and tones, the false-positive bar's colour; enabling sends `PUT /api/rules/<id>` with `{ enabled }` alone
  at once; disabling asks "Disable <code>?" first and sends nothing on Cancel; a failed save puts the switch back;
  the toasts' text. Shown by unit or component tests written from the old code.
- AC4 The rule editor sends the old component's requests and follows its rules: Publish sends severity,
  description and every threshold at its proposed value; Run backtest sends the saved thresholds (current) and the
  proposed ones with the chosen lookback (30, 60, 90 or 180 days, 90 by default); an empty threshold or one outside
  its range shows "Must be between <min> and <max>." (numbers with en-US grouping) and blocks Publish and Run
  backtest; the description is required and at most 400 characters, else "A description of up to 400 characters is
  required."; Publish and Discard need an edit, any edit even one typed back to the saved value; Discard restores
  the saved rule and clears the backtest; leaving after an edit asks "Discard unsaved changes?", and a lookback
  change is not an edit; the deltas, the "Current → proposed" chip and the slider step are the old ones; a failed
  backtest toasts "Backtest failed". Shown by unit or component tests written from the old code.

### Criteria agreed (RISC-Q120, rajat.manik, 2026-12-22)

AC1, AC2, AC5, AC6 from "Proposed criteria" and AC3, AC4 from "Proposed criteria, after the fresh reader" are the
card's criteria, as written. Change readiness's "mitigate first": proceed (the failing-first tests are the
mitigation). Consequence: contained, one verifier.

## Test design, Tess (tess, for the card lead ripley), 2026-12-22

Tests commit `fe202fa` (no app code), pushed to `card/RISC-60`; draft pull request
https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/28, linked from the card.

| Criterion | Test | How it is shown |
|---|---|---|
| AC1 | `tests/acceptance/RISC-60-AC1-rules-specs.test.mjs` (5), helper `tests/acceptance/risc60-rules.mjs`: `e2e/rules.spec.ts` blob `a92504e3…` (`git rev-parse cba2465:e2e/rules.spec.ts` in risc-lab) and its eleven titles; `ruleSpecs` is anchored with `$` and selects the eleven; project `rules-desktop` greps `ruleSpecs` alone on the desktop device and runs `rules.spec.ts`; no other list, project or run selects them (the main desktop project's `testIgnore` has `**/rules.spec.ts`); RISC-15's `deferredSpecs` rows for `/rules` and `/rules/R001` stay, and so do the other projects and `test:e2e` | file checks; the eleven e2e specs in the pipeline's E2E step |
| AC2 | `tests/acceptance/RISC-60-AC2-smoke-phone-specs.test.mjs` (4): `resilience.spec.ts` and `ref-mobile.spec.ts` are still byte-identical; `ruleSpecs` selects exactly the `/rules` and `/rules/R001` smoke and phone rows out of all 20 and 17; smoke rows in `rules-desktop`, phone rows in `rules-phone` (the main config's mobile device); no other list selects them | file checks; the four rows in the E2E step |
| AC3 | `src/acceptance/risc-60/AC3-rule-list-rules.spec.ts` (15, server): `enabledCount`, `totalAlerts`, `avgFp`, `noisiest` against the old getters over the seed's ten rules and 9 edge sets (none with alerts, rounding at 60.5 and 60.33, exactly 60, ties in list order, disabled rules); `avgFpTone` and `fpColour` at the boundaries; `rules.save(id, { enabled })` is `PUT /api/rules/<id>` with that patch alone; `rules.list` / `rules.get`. `AC3-rule-list-page.svelte.spec.ts` (10, Chromium, real `api` over the mock back end as the compliance officer): the four cards' value, hint and tone (seed, red above 60, exactly 60 green, none with alerts gives `0%` and `–`, first of a tie); each row's bar colour at 0/44/45/46/60/70/71/72/100; enabling sends only `['/api/rules/R009', { enabled: true }]` with no question and toasts `Rule enabled` / `TM-VEL-02 saved as v2`; disabling asks `{ title: 'Disable TM-CASH-01?', message: <regulators>, confirmLabel: 'Disable rule', danger: true }`, Cancel sends nothing and the switch is back on; confirmed sends `{ enabled: false }` and toasts `Rule disabled`; a failed enable or disable puts the switch back | Unit step |
| AC4 | `src/acceptance/risc-60/AC4-rule-editor-rules.spec.ts` (11, server): `paramError` (null and `''` invalid; min-1, min, max, max+1 and fractions over the seed's parameters), `changed`, `proposed`, `delta`, `rangeStep` (span 1000 gives 1, 1001 gives 100), `descriptionError` (0 and 401 invalid, 400 and spaces valid), `LOOKBACKS`, `formFrom`, `rules.save` and `rules.backtest` (`POST /api/rules/<id>/backtest` with `{ params, days }`). `AC4-rule-editor-page.svelte.spec.ts` (25, Chromium): Publish v2 / Discard disabled until an edit, enabled after an edit typed back or a severity choice; the Publish body for R001 and for R002 (all four params, severity `critical`), the toast `Rule published` / `TM-CASH-01 is now v2`, then `Publish v3` and no leave question; `500`, `100001` and empty give `Must be between 1,000 and 100,000.`, no chip, Publish and Run backtest disabled; R006 gives `Must be between 1,000 and 500,000.`; the boundaries are valid; the description message `A description of up to 400 characters is required.` once left, at 0 and 401 characters, not at 400, and it does not block Run backtest; the chip `Current 10,000 → proposed 1,000`; range steps on R001, R002 and R009; the lookback select (four options, `Last 90 days` by default) and the two backtest requests (saved params and proposed, `days` 90, or 30 after choosing it, which is not an edit); the comparison rows with `+43`, `-5`, `±0`, `text-danger` / `text-success`, `12,345 transactions evaluated.`, the sample link and `3 txns`, `No alerts`; a failed backtest toasts `Backtest failed` with `errorMessage`; Discard restores 10000 and Medium and clears the backtest; leaving after an edit is held and asks `Discard unsaved changes?`, and not without one | Unit step |
| AC5 | `tests/acceptance/RISC-60-AC5-reference-gates.test.mjs` (3), as RISC-56's: strict `tsconfig.json` and `src/lib/core/tsconfig.json` in `npm run check`, the 4 kB style test over `src/`, both pipeline steps, both pages under `src/routes` | gate checks; the pipeline's Check and Build output steps |
| AC6 | `tests/acceptance/RISC-60-AC6-tests-unchanged.test.mjs` (2), as RISC-56's: no test file changed or removed against main's tip; the eight card test files present, every test named `AC<n> ` | Acceptance step; the whole pipeline on the last commit |

Contract the tests set for Build (from the Plan's design; `src/acceptance/risc-60/modules.ts`): `rule-list.ts` exports
`enabledCount(rules)`, `totalAlerts(rules)`, `avgFp(rules)`, `avgFpTone(avg)` (returns `'red'` or `'green'`), `noisiest(rules)`,
`fpColour(rate)` (a hex colour); `[id]/rule-editor.ts` exports `paramError(p, value)` and `descriptionError(d)` (true
means invalid), `changed(p, value)`, `proposed(rule, values)`, `delta(a, b)`, `rangeStep(p)`, `LOOKBACKS`, and `formFrom(rule)`
(severity, description and exactly one array, the param values); `src/lib/core/services/rules.ts` exports `rules` with
`list`, `get`, `save`, `backtest`. The toggle's toast and the disable prompt are checked only on the page, so their
helpers' names are Build's choice. The page tests read the old DOM: `.stat-card` (StatCard), `.bar-list__fill` with an
inline background, `input[type=checkbox][aria-label="Enable <code>"]`, `input[type=number]#p-<key>`, `input[type=range]`
with `aria-label` and `step`, severity `label`s holding a radio with `is-active`, one `textarea`, the select's
`aria-label="Lookback period"`, the buttons `Discard`, `Publish v<n>`, `Run backtest`, and the backtest `table tbody tr`.

How step 3 was done (tests can pass): AC1 and AC2 run green locally (9 of 9); six config mutants in a scratch copy
(`/rules` row unanchored, `rules-desktop` without its grep, one title dropped, main desktop running `rules.spec.ts`, one
byte of the spec changed, the phone project on the desktop device) each fail a named AC1 or AC2 test. `playwright test
-c playwright.pages.config.ts --list --project rules-desktop --project rules-phone` lists exactly the fifteen;
`playwright test --list` lists no `rules.spec.ts`. For AC3 and AC4 a throwaway port (service, both rule modules and two
bare pages written from the old components, in the worktree only for the run, then deleted and the placeholders
restored) passed all 61 AC3 and AC4 tests; five mutants of it (enable without the question, backtest "current" sent
with the proposed params, the lookback marked as an edit, `rangeStep` at `>= 1000`, the tone at `>= 60`) each failed
their tests (11 failures in all). Against the placeholders, every AC3 and AC4 test fails: the 26 server tests with
"... is missing (the RISC-60 port is not built yet)", the 35 page tests with "timed out waiting for the rule table and
its four cards / the thresholds and "Publish" (RISC-60 is not built yet)". Locally: 196 of 196 acceptance checks,
`npm run check` 0 errors, `npm run typecheck:e2e` clean.

Red: pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50992406394 on `fe202fa`:
Acceptance checks, Check, Type check e2e, Build and Build output pass; Unit tests fail with exactly the 61 AC3 and AC4
tests (2,385 others pass, as on main), each for the missing port: 13 "`rule-list.ts` is missing", 9 "`rule-editor.ts`
is missing", 4 "`services/rules.ts` is missing", 10 "timed out waiting for the rule table and its four cards" and 25
"timed out waiting for the thresholds and "Publish"". Gap: the pipeline stops at Unit, so the E2E step was skipped on
`fe202fa`; the fifteen e2e rows were not rerun there (the pages are unchanged from main, where Assess's side-by-side
showed all fifteen fail on the placeholders). Build's first green run is their proof.

Sensitivity check Build must run (each on the real port, in a scratch copy, the named test must fail): (a) enable
without asking for a disable (AC3 "disabling asks …" and e2e "disabling a rule needs explicit confirmation"); (b) send
the proposed params as "current" in the backtest (AC4 "by default 90 days …"); (c) let the lookback select set the
form dirty (AC4 "Last 30 days … not an edit"); (d) `rangeStep` with `>=` (AC4 slider step, R009); (e) the average tone
at `>= 60` (AC3 "an average of exactly 60 is green"); (f) drop the `$` from the `/rules` smoke row (AC1 anchored).

Note: the shared repository was already shallow when this stage began (an earlier `AC… tests unchanged` fetch).

## Build, Engie (engie, for the card lead ripley), 2026-12-22

Commits on `card/RISC-60` after the tests (`fe202fa`, `91efc53`); no test file changed (AC6).

| Roadmap step | Commit | What changed |
|---|---|---|
| 2 | `1bf22b8` | `src/lib/core/services/rules.ts`: `rules.list/get/save/backtest`, the old `RuleService` one request each. `rules/rule-list.ts`: `enabledCount`, `totalAlerts`, `avgFp`, `avgFpTone`, `noisiest`, `fpColour`, plus `toggleToast` and `disablePrompt`. `rules/+page.svelte`: the old inline template (four `StatCard`s shown once loaded, table, switch); enabling saves `{ enabled }` at once, disabling awaits `confirm.ask`, Cancel or a failed save puts `input.checked` back. |
| 3 | `b8e95a2` | `ruleNumber` (the old `number` pipe) moves from `alerts/[id]/alert-detail.ts` to `src/lib/format.ts`, re-exported unchanged from `alert-detail.ts` (fresh reader, finding 2). |
| 3, 4 | `0e07945` | `rules/[id]/rule-editor.ts`: `paramError`, `changed`, `proposed`, `delta`, `rangeStep`, `descriptionError`, `paramsInvalid`, `LOOKBACKS` (default 90), `SEVERITIES`, `formFrom`. `rules/[id]/+page.svelte`: the old template; `dirty` from any `input`/`change` in the form (the case-create pattern), unset by Discard and a load; `confirmLeave(() => dirty)`; the lookback select outside the form; load on `page.params.id` with newest-wins; backtest with `Promise.all` (saved params as current); document title `Rule`. The e2e projects were already in `fe202fa`. |
| 5 | this section | Pipeline green, sensitivity check below. |

Green run on `0e07945` (the last code commit): https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50995151472.
Every step passed: acceptance 196 + build 2, unit 2446 in 130 files, e2e 116 + 100 + 16 + 19 + 15. The commit that adds
this section changes only this file; its run is reported to the lead.

Locally on `0e07945`: `npm run check` 0 errors; `typecheck:e2e`, `build` clean; acceptance 196/196, build tests 2/2;
the RISC-60 unit and page tests 61/61; `rules-desktop` + `rules-phone` 15/15; `npm run test:e2e` all five configs
pass (116, 100, 16, 19, 15). The full `test:unit` failed 54 timing tests in 17 files of other cards while the machine
was at load 28 on 8 cores (other runs). The same 17 files rerun alone with two workers passed 597/597, and the
pipeline passed them all.

Sensitivity check (Test design's list), each mutant in a scratch copy (`git archive` of `0e07945`), then restored:

| Mutant | Fails |
|---|---|
| (a) disabling saves without asking | AC3 page "disabling asks … Cancel sends nothing" (and 2 more AC3 disable tests); e2e `rules.spec.ts` "disabling a rule needs explicit confirmation" |
| (b) backtest "current" sent with the proposed params | AC4 "by default 90 days: one request with the saved thresholds …" (and 2 comparison tests) |
| (c) the lookback select marks the form dirty | AC4 "Last 30 days … choosing it is not an edit" |
| (d) `rangeStep` with `>=` | AC4 "the slider step is 100 when the range spans more than 1000" and the page's R009 step test |
| (e) the average tone at `>= 60` | AC3 "the average card is red above 60, else green" and "an average of exactly 60 is green" |
| (f) the `/rules` smoke row without `$` | AC1 "the pages config declares ruleSpecs, every line anchored with $" |

Main had not moved (`edc88bd`), so no merge was needed. Unusual: the read-only banner and disabled inputs for a
non-editor are ported but unreachable (the route guard), as Plan said; for them the form is neither invalid nor
valid, as Angular's `form.disable()`, so no message or chip shows.

## Build, after the blind review, the card lead (ripley, lead-rajat.manik), 2026-12-22

The blind review (8ff68cb) found two gaps in the tests, not in the code: (1) nothing tested the non-editor path, and
(2) nothing tested that the newest rule load wins over an older late answer. The operator's note asked for both, and
for a test of every guard and user control on both pages. The pages are unchanged; two test files are added beside
the card's acceptance tests (Tess's eight files are unchanged, AC6):

- `src/acceptance/risc-60/AC3-rule-list-guards.svelte.spec.ts` (15): read-only user (analyst, investigator): every
  switch disabled, label `is-disabled` and titled "Only compliance officers and admins can change rules", a click
  sends nothing; editors (compliance officer, admin): enabled, no title; the busy guard (only the saving switch is
  disabled, enabled again after success or failure); the skeleton while loading; a failed load's error and
  "Try again"; each row's link to `/rules/<id>`, disabled rows muted and the mute following the switch; the role
  guard of `/rules` (`+layout.ts`, which covers the editor too): analyst and investigator refused with "Access
  restricted" and a 307 to `/dashboard`, officer and admin let in, the sign-in guard first.
- `src/acceptance/risc-60/AC4-rule-editor-guards.svelte.spec.ts` (23): read-only user: the banner, no Publish or
  Discard, all 13 form controls of R002 disabled, no message or chip, lookback and Run backtest enabled, the backtest
  sending the saved thresholds as current and proposed, leaving not held; editors: no banner, controls enabled;
  newest load wins (an older answer, and an older error, arriving last are dropped; the previous rule stays until
  the new one answers, which loads with nothing to discard); the skeleton; a failed load ("Could not load rule");
  Publish and Discard disabled while publishing; a failed publish keeps the edit; Enter in a threshold publishes
  nothing; "Running…" and the skeleton while the backtest runs, and a failed backtest; the slider and the number
  input bound both ways; an emptied description not yet left shows no message; "View alerts", the breadcrumb, the
  status badge; the leave question goes on when confirmed, stays when cancelled.

Sensitivity check, each mutant applied to the page in this worktree, the RISC-60 page tests run, the page restored:

| Mutant | Fails |
|---|---|
| L1 list `canEdit` always true (finding 1) | 2: read-only analyst, investigator |
| L2 list switch not disabled while busy | 2: busy guard tests |
| L3 list "Try again" does nothing | 1: failed load |
| L4 list rows never muted | 2 |
| L5 list switch title dropped | 2: read-only tests |
| L6 list skeleton never shown | 1 |
| L7 list row link to `/rules` | 1 |
| E1 editor `canEdit` always true (finding 1) | 2: read-only analyst, investigator |
| E2 editor answer without `run === loadRun` (finding 2) | 1: "an older load that answers last is dropped" |
| E3 editor error without `run === loadRun` | 1: "an older load that fails last shows no error" |
| E4, E5, E6 textarea, severity, slider enabled for a non-editor | 2 each |
| E7 banner gone | 2 |
| E8 Publish not disabled while saving | 2 |
| E9 Discard not disabled while saving | 1 |
| E10 Run backtest not disabled while running | 1 |
| E11 a failed publish leaves `saving` set | 1 |
| E12 slider unbound | 1 |
| E13 failed load hidden | 1 |
| E14 "View alerts" without the code | 1 |
| E15 no "Running…" label | 1 |
| E16 a failed backtest leaves it running | 2 |
| E17 Run backtest disabled for a non-editor | 4 |
| G1 `+layout.ts` without `requireRole` | 2 |
| G2 `requireRole` before `await parent()` | 1 |

Locally: the RISC-60 page tests 73/73 (35 before, 38 new), twice; `npm run check` 0 errors; acceptance 196/196.

## Verify, Verify (Tess), 2026-12-22

Verdict: **sent back to Build**. Checked main `edc88bd` against head `861ae95`, and the reference risc-lab `cba2465` against head, in fresh clones. The card's own source was not read.

**Limit of this check.** The person's answer agrees AC1 to AC6 "as written" in this card file, and the tracker holds no copy of their wording. A verifier may not read this file, so the criteria below are taken from the test names and the tests' header comments, and the reference app was the yardstick.

### Criteria

Pipeline run on the head: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51017160902 (success: acceptance 196, build output 2, unit 2484, e2e 116 + 100 + 16 + 19 + 15). Earlier failing runs on this branch: 50992406394 (`fe202fa`) and 50993350462 (`91efc53`), both failing at the "Unit tests" step.

| Criterion | Tests | Pipeline | Verdict |
|---|---|---|---|
| AC1 old rules e2e spec, 11 tests | `RISC-60-AC1-rules-specs.test.mjs`, `e2e/rules.spec.ts` in `rules-desktop` | pass, 11 of 11 | holds |
| AC2 smoke and phone rows for /rules and /rules/R001 | `RISC-60-AC2-smoke-phone-specs.test.mjs`, 2 smoke and 2 phone rows | pass | holds |
| AC3 rule list and role guard | `AC3-rule-list-*.spec.ts` (40) | pass | holds, side by side agrees |
| AC4 rule editor | `AC4-rule-editor-*.spec.ts` (59) | pass | **differs from the old editor**, findings 1 to 3 |
| AC5 reference gates | `RISC-60-AC5-reference-gates.test.mjs`, Check and Build output steps | pass | holds |
| AC6 existing tests unchanged | `RISC-60-AC6-tests-unchanged.test.mjs` | pass | holds |

### Side by side

Reference against head, production builds, Chromium: 136 scenarios, 763 snapshots, 89 screenshots. Compared: the page's elements, text, classes, control states and values, dialogs and toasts, address, title, focus, console errors, and the stored rules and audit entries. Covered: list and editor for all roles; all ten rules toggled, confirmed, cancelled, reloaded; every threshold of every rule at empty, both sides of each edge, fractions, negative and huge; every lookback; publish, discard, descriptions (0, spaces, 400, 401, unicode); failures and in-flight states; ten altered data sets; leaving four ways; tab order; phone, tablet, small, dark; Arabic, Hindi, Persian and German locales, each in its own time zone; two further time zones.

Main against head on 14 other routes for two roles (28 screenshots, for the shared files the change touches): same, except one-second jitter in seeded times.

Findings the change caused, not accepted by any answer, and not seen by any test:

1. **Each threshold in the editor is 8px taller.** Reference Thresholds card: 143px on R001, 452.75px on R002. Head: 151px and 484.75px. The stylesheet has `.param__foot:empty { display: none; }`. In the head the footer holds a whitespace text node when it has no message and no chip, so `:empty` does not match and the grid's 8px gap stays. Show it: on `/rules/R001`, `document.querySelector('.param__foot').matches(':empty')` is true on the reference and false on the head.
2. **A failed backtest shows one toast too many.** With both requests failing, the reference shows "Action failed" and "Backtest failed"; the head adds a second "Action failed". The reference drops the other request when the first fails (`forkJoin`). Show it: failure injection on, open a rule, Run backtest.

Differences that need the person's category (asked on the card):

3. **Slider and number box.** In the reference neither follows the other: click the slider's middle on R001 and the box still reads 10000 while the chip says 50,500. In the head they stay in step. The card's tests "AC4 moving the slider sets the threshold, shows the chip and is an edit" and "AC4 typing a threshold moves the slider" pin the new behaviour. Proposed: intended (it corrects a fault of the old page).
4. **Browser Back from an edited rule.** Reference: the address already reads /rules while the question is open, and after Cancel a second Back skips the list and lands on the dashboard. Head: the address stays, and a second Back asks again. It comes from the shared leave guard already on main, not from this change. Proposed: intended.

Everything else agreed. Left out or masked, with why: times of day in stored records (they follow page load); framework host elements, framework classes and comments, collapsed whitespace; option values of the select; the dashboard's content (a placeholder on main). Nine screenshots differ by at most 27 pixels and a colour step of 4 (edge smoothing). Existing shell and alerts-page markup, not this card's: spacing inside the account button's text, and `novalidate` on the alerts toolbar. To look behind findings 1 and 3, the last sweep hid the slider and box values and the footer gap; an earlier sweep ran with neither hidden.

Instrument: main against head on the rules pages reports the placeholder, so the comparison sees a missing page. The reference was built on Node 24, not its Node 18.

Not done: the mutant check, which is owed before acceptance and not before a send-back. Not tested: a change of rule id inside the open editor (no link in the app does it; unit tests cover it).

For Build: fix 1 and 2, each with a test that fails first. Leave 3 and 4 until the person answers.

## Build, after Verify, the card lead (ripley, lead-rajat.manik), 2026-12-22

Verify (75a3825) sent back findings 1 and 2; the person accepted 3 and 4 as intended (RISC-Q121, hardayal), so
the slider and box staying in step and the shared leave guard are unchanged. Each fix has a test that failed first
(`4934938`, red: 5 of 5 failing for the right reason), then the fix (`e2bb725`):

1. **Empty threshold footer.** `.param__foot` held a whitespace text node, so `:empty` never matched and the 8px grid
   gap stayed. The footer now has no whitespace inside; with no message and no chip it matches `:empty`, as the old.
   Tests (`src/acceptance/risc-60/AC4-rule-editor-verify.svelte.spec.ts`): every footer `:empty` on R001 and R002
   before any edit; not empty with the chip or the range message, empty again once undone.
2. **One "Action failed".** The two backtest requests ran in `Promise.all`; with both failing, each toasted
   "Action failed". The first to fail now aborts the other through an `AbortController`, as `forkJoin`
   unsubscribed it. `api.post` takes the `RequestOptions` that `api.get` already took (RISC-24);
   `rules.backtest` passes them only when given, so Tess's service test of the two-argument post holds. Test: latency
   30 ms, failure rate 1, Run backtest: the toasts are exactly "Action failed", "Backtest failed".

Sensitivity: the footer's old markup is the red run (4 footer tests fail); removing `drop.abort()` fails the
backtest test (1). Locally on `e2bb725`: `npm run check` 0 errors; acceptance 196/196; build and build tests pass;
RISC-60 and `src/lib/core` unit tests 468/468; `rules-desktop` + `rules-phone` 15/15. Acceptance tests of Test design
unchanged.

## Verify, Verify (Tess), 2026-12-22, second run

Verdict: SEND BACK to Ready to build. Checked head `805d186` against main `2459cfa` and the reference risc-lab `cba2465`.
Source-blind: I read the criteria (sections "Proposed criteria", "Proposed criteria, after the fresh reader", "Criteria
agreed"), the person's answers RISC-Q120 and RISC-Q121, the build files, README and the pipeline. Nothing else of this file.

### Criteria

| Criterion | Evidence | Result |
|---|---|---|
| AC1 eleven rules e2e tests | `e2e/rules.spec.ts` byte-identical to risc-lab `cba2465` (cmp). Pipeline run 51055732504 on `805d186` green; my run of projects `rules-desktop` and `rules-phone`: 15/15 on head, 15/15 on the reference, 15/15 fail on main | holds |
| AC2 smoke and phone rows | same run, `/rules` and `/rules/R001` rows | holds |
| AC3 rule library | side by side below: identical over 13 scenarios and 17 screenshots, apart from focus after a keyboard toggle (difference B) | holds; B needs a category |
| AC4 rule editor | side by side below: a failed backtest shows two "Action failed" toasts where the old app shows one (difference A) | **fails** |
| AC5 reference gates | pipeline `Check` and `Build output` steps green on `805d186` | holds |
| AC6 tests unchanged, pipeline | no existing test file modified (`git diff --name-status` from the merge base: only additions besides the two Playwright configs, `api.ts`, `format.ts`, `alert-detail.ts` and the two pages). Pipeline green on `805d186`. But the pull request now conflicts with main (below), so the final commit is still to come | open |

Red run: 50992406394 on `fe202fa` (Test design), failing as expected.

### Side by side

Old: risc-lab `cba2465` built in Docker `node:18`, production build. New: head `805d186`, `npm run build`, `vite preview`.
Same Playwright probe against both (my own, in my scratch folder): 63 scenarios, 75 full-page screenshots, viewport 1440x900,
plus phone 390x844, locale de-DE / Europe/Berlin and ar-EG / Asia/Kolkata. Observed per step: URL, title, text of `main`,
every visible control (value, disabled, min, max, step), toasts, dialogs, field errors, chips, delta cells, bar widths and
colours, stat cards, the mock database's rules and last audit entries, focus, page width, and screenshot pixels (raw RGB).
Inputs: every rule R001-R010 loaded; thresholds 999, 1000, 100000, 100001, empty, 1234.5, -1, 0, 1e3, 99999.99, 12000,
10000, typed back to the saved value; a four-threshold rule with one field invalid then fixed; slider by keyboard;
description empty, spaces, 400 and 401 characters, untouched; severity change and publish, then reload; publish failure;
backtest at 30, 60, 90, 180 days, unchanged, stricter, failure; Discard after a backtest; leaving after a lookback change
only, after an edit (cancel, then confirm), after a publish; View alerts; list as officer and admin; analyst, investigator
and signed-out deep links; enable, disable (Cancel, Escape, confirm), each with a failed save; list load failure and Retry;
false-positive rates at 44/45/46, 59/60/61, 70/71, 0, 100, all at 60, all at 61, no alerts, ties, rounding.

Masks: relative times ("20d ago") as `<rel>`; the select's internal option value (Angular writes `2: 90`, the new page `90`;
the visible text is the same). Nothing else.

Differences, grouped:
- Slider and number box in step (thumb pixels, range value): accepted, RISC-Q121 item 1.
- Analyst and investigator land on the dashboard placeholder, not the old dashboard: the dashboard is another card. Not this change.
- Focus after clicking a main-menu link goes to the page body on every page, rules included: the shared shell on main. Not this change.
- 7 pixels of the textarea's resize grip after Publish: rendering noise, no other field differs.
- **A. A failed backtest with no latency shows an extra toast.** With the app's own fault injection (Administration: latency
  0 to 0 ms, failure rate 50%), 40 backtests each: old 32 x "Action failed + Backtest failed", 8 results; new 25 x
  "Action failed + Backtest failed", 7 x "Action failed + Action failed + Backtest failed", 8 results. Forced (both
  requests fail, latency 0), three runs each: old always one "Action failed", new always two. With latency 150-550 ms
  the two agree in every order I tried (first fails, second fails, both fail, same latency). The old page cancels the
  second request when the first fails; at zero latency the new one still completes it. Category: none given; the earlier
  send-back named this toast and RISC-Q121 did not accept it. Direction: different. Source: the change. Reach: user.
  Reproduce: `node scripts/natural.mjs <base> <tag> 40` and `node scripts/probe3.mjs <base> <tag> 0 0 '[0,0,0,0]'` in
  `.prime/tmp/RISC-60/tess-verify/` (programme folder).
- **B. Focus after toggling a rule with the keyboard.** Old: the row is redrawn and focus drops to the page body; the
  next Tab goes to that row's rule link. New: focus stays on the switch; the next Tab goes to the next row's link. Mouse
  use is the same. Direction: different (arguably better). Source: the change. Reach: user. Needs a person's category.

### The pull request conflicts with main

`git merge-tree` of `805d186` with main `2459cfa`: conflict in `playwright.pages.config.ts` (RISC-57 added
`screeningListSpecs` and project `screening-lists-desktop` where this card adds `ruleSpecs` and `rules-desktop`,
`rules-phone`). GitHub reports the pull request as CONFLICTING. Bringing the branch up to date changes the final commit,
so AC6's pipeline run is still to come.

### Sensitivity check

Not run: owed before an accept, not before a send-back. No test of this branch sees difference A (the pipeline is green).

## Build, after the second Verify, the card lead (ripley, lead-rajat.manik), 2026-12-22

Verify's second run (15be9fb) sent back difference A; the person accepted B as intended (RISC-Q127), so focus after
a keyboard toggle is unchanged. The operator's note asked for a failing test at zero latency first, a test forcing
both backtest requests to fail, and the `playwright.pages.config.ts` conflict with main resolved keeping both lists.

1. **Failing first** (`5aaeef3`, `src/acceptance/risc-60/AC4-rule-editor-zero-latency.svelte.spec.ts`, latency 0):
   both requests forced to fail (failure rate 1), three runs, toasts exactly "Action failed", "Backtest failed"; the
   first backtest's `MockApi.handle` throws, and the other must never reach `handle`; neither failing, both reach it
   and the comparison shows. Red on `805d186`: 4 of 5 fail (three runs toast "Action failed" twice; `handle` called
   twice for backtest), the success case passes.
2. **Cause.** At latency 0 the mock answers with no timer, so both requests failed (and toasted, in `api.ts`'s
   error step) before the editor's `catch` could abort the other. The old fake back end always answered through
   `timer(latency)`, a task later, so forkJoin's unsubscribe cleared the other's timer.
3. **Fix** (`7a6c67e`, the editor page only): each backtest request starts on a task of its own
   (`setTimeout(0)`), and one whose signal is already aborted is not sent. A first try in `api.ts` (every request
   with a signal waits a task at latency 0) broke RISC-36's "a failed escalation to an existing case keeps the dialog
   open" (the case list's loads carry a signal), so it was reverted; `api.ts` is unchanged by this round.
4. **Merge of main** (`762603c`): `playwright.pages.config.ts` keeps RISC-57's `screeningListSpecs` and project
   `screening-lists-desktop` beside `ruleSpecs`, `rules-desktop` and `rules-phone`; nothing else conflicted.

Sensitivity: with the delay kept and `drop.abort()` removed, 5 tests fail (the four new failure tests and the
earlier 30 ms one). Locally on `762603c`: acceptance 208/208 (RISC-57's and RISC-60's AC6 included), build tests 2/2,
`npm run check` 0 errors, `typecheck:e2e` and `build` clean; RISC-60, RISC-36 and `src/lib/core` unit tests
503/503; `rules-desktop`, `rules-phone` and `screening-lists-desktop` 25/25.

### Checkpoint (ripley, 2026-12-22)

Build's exit criteria hold on `c13e76e` (pipeline 51076956598 green: acceptance 208, build 2, unit, e2e 127 + 110 + 16
+ 19 + 15; the pull request is mergeable with main). The move to Ready for review was refused: that stage is full
(RISC-58, RISC-61). Decisions: the fix stays in the editor page, not `api.ts`. Open items: none. Next step: when
Ready for review has room, move RISC-60 there with no further work. Waits on no card.

## Build, after the blind review, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

The blind reviewer sent back one fault: AC6 (`tests/acceptance/RISC-60-AC6-tests-unchanged.test.mjs`) diffs main's
tip against HEAD, so once RISC-61 merged (main `366b1a3`) it listed `e2e/admin.spec.ts` and `src/acceptance/risc-61/*`
as removed. The test is left unchanged (acceptance tests stay as Test design wrote them); the branch is brought up to
date instead, which is what the test expects.

1. **Merge of main** (`657ef75`): `playwright.config.ts` ignores both `rules.spec.ts` and RISC-61's `admin.spec.ts`;
   `playwright.pages.config.ts` keeps `ruleSpecs`, `rules-desktop`, `rules-phone` beside RISC-61's
   `userManagementSpecs`, `admin-users-desktop`, `admin-users-phone`. Nothing else conflicted.
2. **Proof.** Locally on `657ef75`: `node --test tests/acceptance/*.test.mjs` 222/222, AC6 included. Pipeline run
   51257270707 on `657ef75` green: acceptance 222, build 2, unit 2606 (149 files), e2e 127 + 117 + 16 + 19 + 15.
   Pull request 28 is ready for review and MERGEABLE.
3. **Main moved again** (RISC-62 merged, `75c35fe`) while that ran; merged with no conflict. Locally after it:
   acceptance 237/237 (RISC-62's included). The pipeline on the commit with this line is the final proof; its run
   is named in the done comment.

Note for later cards: AC6 compares with main's current tip, so it goes red whenever main gains a test file this
branch lacks; a branch waiting in review needs main merged again before it is accepted.

## Verify, Verify (Tess), 2026-12-23, third run

Checked main `75c35fe` against the pull request head `2430eaa` (PR #28, mergeable, head contains main). Briefed from the
card description, the person's three answered questions, `.prime/facts.md` and the build files. The criteria text was
read from this file's two "Proposed criteria" sections only, the ones the person's first answer names. No `Note:` line
was in the brief. Verdict: every criterion holds, accept.

Disclosure: while making the "change undone" mutant, a `git diff` I meant to write to a file printed the rules pages'
change to my screen. The side-by-side runs below were finished before that. Only the mutants came after, and mutants
may be written from the source.

### Criteria (pipeline run 51260168276 on `2430eaa`, success)

| Criterion | Test | Result |
|---|---|---|
| AC1 | `e2e/rules.spec.ts` (byte-identical to risc-lab `cba2465`, checked with `cmp`), 11 tests in `rules-desktop` | 11 passed |
| AC2 | `/rules`, `/rules/R001` smoke rows (`rules-desktop`) and phone rows (`rules-phone`) | 4 passed |
| AC3 | `src/acceptance/risc-60/AC3-*` (rules, page, guards) | passed (unit step 2642/2642) |
| AC4 | `src/acceptance/risc-60/AC4-*` (rules, page, guards, verify, zero latency) | passed |
| AC5 | `npm run check`, component style budget, `RISC-60-AC5-reference-gates` | passed |
| AC6 | `RISC-60-AC6-tests-unchanged`, whole pipeline | passed. Only test configs changed among existing files: `rules.spec.ts` is added to `testIgnore` and two `rules-*` projects are added |

Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50993350462 (AC3 and AC4 tests failing
before the build). Local rerun of the card's unit and component tests on the head: 109/109.

### Side by side (my own probe, Playwright, desktop 1440x900)

- The old app was risc-lab `cba2465`'s production build. The new app was the head's production build, made in a fresh
  clone. Each was served by its own server.
- Inputs: 46 scenarios, 187 snapshots, all run on both apps.
  - Role guard for four personas.
  - Every switch on the list: enable, and disable with Cancel and then confirm. Escape on the question. Reload.
  - Failed enable, failed disable and failed list load. A fault was forced by holding `Math.random` at 0 with a
    failure rate of 0.5, and at 0.99 otherwise.
  - Each of the ten editors and R999.
  - R001 threshold sweep over 14 values: empty, 0, -1, 999, 1000, 1001, 9999.5, 10000, 99999, 100000, 100001, 1e3,
    1e6 and 0010000.
  - min-1, min, max and max+1 for every threshold of every rule.
  - Description lengths 0, space, 399, 400, 401. A severity change, and a value typed back to the saved one.
  - A backtest for each of 30, 60, 90 and 180 days, untouched, then Discard. A failed backtest.
  - Publish of every field on R002, then reload. A failed publish. Publish twice.
  - Leave after a lookback change only, and after an edit. "View alerts".
- Compared, separately for each snapshot: the main region's text, toasts, dialogs, number inputs and sliders (value,
  min, max, step), switches, the main region's buttons with enabled state, selects, and the stored mock database (the
  rules and the last three audit records).
- Masks: month-name dates, clock times and "n ago" in text. ISO timestamps in stored data. Runs of spaces collapsed.
- Result: text, toasts, dialogs, buttons, switches and stored data match in every snapshot. The differences, by kind:
  1. The slider follows the number box (108 snapshots). Moving the slider by keyboard also moves the box (3
     snapshots). This is accepted: answer 2, item 1.
  2. The select's DOM option values read "2: 90" in Angular and "90" in Svelte. This is Angular's hidden value
     encoding. The labels, the chosen option and the requests sent are the same, and no user sees it.
  3. An analyst or investigator sent to `/dashboard` sees main's placeholder dashboard. The "Access restricted" toast
     and the URL are the same. The dashboard is not part of this card.
- Environment: the same 5 scenarios under locale ar-EG and time zone Asia/Kolkata on both apps. The same differences,
  kinds 1 and 2, and nothing else.
- Main against head on pages outside the rules area that the change touches through shared code (`api.ts`,
  `format.ts`, alert detail): 13 routes and 40 alert detail pages, for admin, officer and analyst, 159 pages in all.
  They are identical once clock times are masked. Without the mask, seed times differ by one minute, because the two
  runs were a minute apart.
- Instrument: the card's tests compare with no expected files, so there was nothing to regenerate.
- Not probed: browser Back with unsaved changes, and keyboard focus after a switch. Both are accepted (answer 2, item 2,
  and answer 3).

### Sensitivity check (mutants of my own, in a fresh clone, `npx vitest --run src/acceptance/risc-60`)

All 23 were killed:

- M0, the change undone, with the rules pages and the rule service as on main: 104 tests fail. The head's
  `rules-desktop` and `rules-phone` e2e projects run against main's build: 15 of 15 fail.
- AC3 mutants:
  - The enable toast title.
  - The disable question title.
  - Enabling sends more than `{ enabled }`.
  - Disabling without asking.
  - A failed save keeps the switch.
  - Cancel leaves the switch off.
  - The colour boundary at 70.
  - The tone boundary at 60.
- AC4 mutants:
  - The "Backtest failed" text.
  - The description limit at 401.
  - The description not required.
  - The slider step boundary.
  - Lookback default 30.
  - The backtest ignores the lookback.
  - Current uses proposed.
  - The range message without grouping.
  - Publish drops the description.
  - Discard keeps the backtest.
  - A lookback change counts as an edit.
  - An empty threshold is accepted.
  - A value typed back is not an edit.
  - Publish sends the saved thresholds.

The clone is restored. The recipes and failing test names are kept in my scratch folder (`sens-results.json`).

### Gaps

None inside a criterion. Outside them: nothing to name in the accept question.
