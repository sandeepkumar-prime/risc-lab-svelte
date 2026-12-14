# RISC-28: Badge, status label and country name components

Slice 4 of the shared components work (split agreed in RISC-Q14 on RISC-14: "one last card" for the shared parts that need other cards). Branch `card/RISC-28`, made from `origin/main` at `19bd306` (the local `main` of the person's checkout was stale at `1f38791`; the branch was moved to the remote head before any commit).

## Assess, the card lead, 2026-12-14

The whole old `shared` folder was assessed on RISC-14 (`docs/cards/RISC-14.md`, section Assess). This section adds what is particular to this card.

### Scope as it stands

The agreed slice 4 held: status label, country name, badge, timeline, notes, has-role, load-state, toast container and confirm dialog. Since then:

| Part | Where it is now |
|---|---|
| status label (`statusLabel`) | Moved to RISC-27 by the person's answer RISC-Q46 (comment on this card, 2026-12-14). RISC-27 is in Test design; it lands in `src/lib/format.ts`. |
| toast container, confirm dialog | Done on RISC-12: `src/lib/shared/components/ToastContainer.svelte`, `ConfirmDialog.svelte`, on main. |
| badge | **This card.** Needs `statusLabel`, so its Build waits for RISC-27's merge. |
| country name (`countryName`) | **This card.** |
| timeline, notes, has-role directive, load-state helper | **No card holds them.** Not in this card's title, yet part of the agreed slice 4. A decision for Plan (below). |

### What the old code is (risc-lab `cba2465`)

| Old code | Lines | Needs | Proposed new home |
|---|---|---|---|
| `shared/components/ui.components.ts` 55-100: `TONES` table and `BadgeComponent` (`value`, `kind`, `label`, `dot = true`, `toneOverride`) | 46 | `statusLabel` (RISC-27), `.badge*` classes (in `src/app.css` from RISC-14) | `src/lib/components/Badge.svelte`, tones in `src/lib/badge.ts` or the component's module script |
| `shared/pipes/pipes.ts` 64-70: `CountryNamePipe` | 7 | `COUNTRIES` (on main, `src/lib/core/mock/reference-data.ts`, RISC-8) | `countryName` in `src/lib/format.ts` |
| `shared/components/ui.components.ts` 290-315: `TimelineComponent` | 26 | `TimelineEvent` (on main), Icon (on main), Angular `date` pipe `'MMM d, y, HH:mm'` (no port yet) | `src/lib/components/Timeline.svelte` |
| `shared/components/ui.components.ts` 317-359: `NotesComponent` | 43 | `Note` (on main), Avatar, EmptyState (on main), the same date format | `src/lib/components/Notes.svelte` |
| `shared/directives/directives.ts` 6-26: `HasRoleDirective` | 21 | auth service (on main, `src/lib/core/services/auth.svelte.ts`, `hasRole`) | a `HasRole.svelte` wrapper with `children` and `else` snippets |
| `shared/load-state.ts` | 19 | `errorMessage` (old `core/interceptors`; check where RISC-11 put it) | `src/lib/load-state.ts`, promise-based |

Badge use in the old app: 48 places in 18 page files; 23 set `label`, `dot` or `toneOverride`. No old e2e spec selects `.badge`; page cards' e2e specs read the badge text.

### Change map

- New files in `src/lib/` (above), exported through `src/lib/index.ts`. Existing files changed: `src/lib/index.ts`, and `src/lib/format.ts` (one function added beside RISC-27's `statusLabel`).
- Entry points: none yet. No page on main draws a badge, timeline or notes; page cards (alerts, cases, customers, SAR, rules, screening, admin, dashboard) will.
- Styling: every class used (`.badge*`, `.timeline*`, `.notes*`, `.note*`) is in `src/app.css` from RISC-14.
- Tests: Node specs beside `src/lib/format.ts`; browser specs `src/lib/components/<Name>.svelte.spec.ts`; acceptance checks in `tests/acceptance/`.

### Commands (the new app's own, as `.prime/facts.md` lists them)

`npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (or `BASE_URL` to a server started elsewhere), `node --test tests/acceptance/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`, job `ci`.

Traps on this machine: `node --test` needs the glob quoted (or a cwd at the worktree root); a directory argument fails. Port 4317 was taken by another card's run, so `npm run test:e2e` refused to start; the pipeline is the e2e proof here.

### Baseline (before the change)

- Pipeline on main at `19bd306`, [run 49244019776](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49244019776): green. Acceptance 45 of 45, build output 2 of 2, unit 970 of 970 (56 files), e2e 33 of 33 (read from the run's log).
- In this card's worktree (macOS, Node 24.22.3): `npm ci` ok; `npm run check` 0 errors, 0 warnings, 425 files; acceptance 45 of 45; `npm run test:unit` 970 of 970 in 56 files (Chromium ran locally); `npm run build` ok; build output 2 of 2. e2e not run locally (port 4317 busy, above).

### The reference's gates

Already in `.prime/facts.md` (RISC-6, RISC-27). Nothing new for this card.

### Change readiness

Verdict: **proceed with review**: new files only; no codebase assessment of the new app, nothing built yet to compare, no canary. Card: `.prime/tmp/RISC-28/readiness/changes/Port-badge-component-and-countryName-2026-12-14.md` in the programme folder.

### Side-by-side

- `countryName`: RISC-14's record holds the old pipe's output for **12 inputs** (`docs/cards/RISC-14-sbs/golden-ref.json`, key `countryName`). Script: `docs/cards/RISC-28-sbs/country-sbs.mjs <golden-ref.json> <src/lib/core/mock/reference-data.ts>`.
  - The new app's closest existing function, `referenceData.countryName` (RISC-12): **3 differences** of 12, one group: empty input. Old pipe gives `—` for `null`, `undefined` and `""`; the service gives the input back (`null`, `undefined`, `""`). The service is right for what it ports (the old reference-data service did the same, RISC-12's record), so the pipe needs its own function; pages must not call the service in its place.
  - The old pipe's body over the new app's bundled list (45 countries): **0 differences**. The data on main matches the old list for every recorded code.
  - Oddities to keep: a lower-case code (`us`) is not found and comes back as `us`; an unknown code (`ZZ`, `XX`) comes back unchanged.
- Badge: no new code yet. What it must keep, read from the old class: tone is `toneOverride`, else `TONES[value]`, else `neutral`; the text is `label`, else `statusLabel(value, kind)` (so `—` for an empty value); the dot shows unless `dot` is false. Proposed proof for Plan: record the old component's class, dot and text over every `TONES` key x every `kind`, plus empty, unknown, `label` and `toneOverride` inputs, from the old class with stubbed decorators (as RISC-27 did), and compare the new component's DOM with it.
- Timeline, notes, has-role, load-state (if Plan keeps them here): record ordering (newest first, ties kept in input order), icon per event type, the date text `MMM d, y, HH:mm` in UTC and en-US, the notes form (trim, empty refused, 2000 limit, counter, busy text), has-role's show, else and hide as the user changes.

### Is it one slice? (INVEST)

- Badge and country name alone: about 80 new lines. With timeline, notes, has-role and load-state: about 300 new lines plus a small date formatter. Either is under the 400-line limit, one pull request.
- Independent: no, Build of the badge waits for RISC-27's merge (`statusLabel`). Everything else needs only main.
- Negotiable, valuable (every page card draws badges), estimable, testable: yes.
- One slice either way; no split proposed.

### Decisions for Plan (each with my proposed default)

1. **Timeline, notes, has-role and load-state.** No card holds them. Take them into this card (the agreed slice 4), or leave them to a new card. Default: **take them here**, as the person decided "one last card" on RISC-Q14; the card's title then reads "Badge, country name, timeline, notes, has-role and load-state".
2. **When Build starts.** Default: Plan and Test design go ahead now; Build starts when RISC-27 is merged, and imports `statusLabel` from `src/lib/format.ts`.
3. **Consequence.** Default: **contained** (display code in the new app; has-role hides controls but the routes' guards, RISC-11, are the real access check). One verifier.

### Decisions I took myself (SA-3)

- `countryName` becomes its own function in `src/lib/format.ts`, with the pipe's `—` for empty input; `referenceData.countryName` stays as it is (it ports a different old function).
- The 5 `statusLabel` and `countryName` tests of the old `pipes.spec.ts` that RISC-19 left for slice 4: the `countryName` one is ported here; the four `statusLabel` ones go with `statusLabel` on RISC-27 (to be confirmed with RISC-27's tests at Test design; if they are not there, this card ports them).
- Branch moved from the stale local `main` to `origin/main` before the first commit.
- Change readiness run with `--intent` and `--files`, no `--run`: nothing is built to compare.

### Gaps

- e2e not run in the worktree (port 4317 held by another run; an environment prefix for `BASE_URL` needs approval here). The main pipeline's e2e result is the baseline.
