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
