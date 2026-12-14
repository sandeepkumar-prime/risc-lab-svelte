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

## Plan, the card lead, 2026-12-14

### Known differences

One group, found in Assess: **`countryName` on empty input.** The old pipe gives `—`; the new app's `referenceData.countryName` (RISC-12, a port of the old reference-data service) gives the input back. Not a difference of the port: the new `countryName` function keeps the pipe's `—`, and the service keeps the service's behaviour. Category: **keep today's behaviour** for both.

Two the old code has that the port keeps unless the person says otherwise:

- **Badge on a value that is an object key** (`constructor`, `toString`): the old `TONES[value]` finds the built-in function, so the class reads `badge--function Object() ...`. No page passes such a value (all come from the app's status enums). Category proposed: **outside the agreed inputs**; the new code uses the same lookup and no test covers it.
- **Timeline and notes with an unparseable date**: Angular's date pipe throws and the item does not draw. Category proposed: **outside the agreed inputs** (the mock API writes ISO dates only).

### Design

- `src/lib/format.ts`: `countryName(code)`, the old pipe's body over `COUNTRIES` from `src/lib/core/mock/reference-data.ts`; and `dateTime(value)`, Angular's `'MMM d, y, HH:mm'` (en-US, the browser's time zone, as Angular's date pipe), written with `Intl.DateTimeFormat` parts so the comma and spacing are Angular's (`Dec 14, 2026, 09:05`).
- `src/lib/components/Badge.svelte`: props `value`, `kind = 'plain'`, `label = ''`, `dot = true`, `toneOverride = ''`; the old `TONES` table copied; draws `<app-badge><span class="badge badge--{tone}">{#if dot}<span class="badge__dot"></span>{/if}{label || statusLabel(value, kind)}</span></app-badge>`, host element as RISC-19's components, no whitespace Angular would drop. `statusLabel` imported from `src/lib/format.ts` (RISC-27).
- `src/lib/components/Timeline.svelte`: prop `events`; sorted copy, newest first (`b.at.localeCompare(a.at)`); the old `EVENT_ICON` table, `info` for an unknown type; `Icon` size 14; meta `"{actor} · {dateTime(at)}"`.
- `src/lib/components/Notes.svelte`: props `notes`, `busy`, `readonly`, `placeholder = 'Add an investigation note…'`, `onadd(text)`; a `draft` in `$state`; form hidden when `readonly`; `maxlength="2000"`, counter `{draft.length}/2000`; button disabled when `!draft.trim() || busy`, text `Saving…` when busy else `Add note`; submit calls `onadd(draft.trim())` and clears; `EmptyState` with the old icon, title and message when there are no notes; list newest first with `Avatar` size 30.
- `src/lib/components/HasRole.svelte`: props `roles`, `children`, `else` snippet; reads `auth.user` (a `$state` getter, so it follows sign-in and sign-out as the old `user$` subscription did); draws children when the user's role is listed, else the `else` snippet, else nothing.
- `src/lib/load-state.svelte.ts`: `LoadState<T>` as old; `withLoadState(promise)` returns an object whose `current` is `{ loading: true }`, then `{ loading: false, data }` or `{ loading: false, error: errorMessage(err) }` with `errorMessage` from `src/lib/core/http/api.ts`. The old one was an rxjs operator; the new app has no rxjs, and its services return promises (RISC-24).
- `src/lib/index.ts` exports all of them.

### Roadmap (Build; each step one commit with its tests green)

1. `countryName` and `dateTime` in `format.ts`, with the ported `countryName` spec test.
2. `Badge.svelte` (needs RISC-27 merged, for `statusLabel`).
3. `Timeline.svelte` and `Notes.svelte`.
4. `HasRole.svelte` and `load-state.svelte.ts`.
5. Exports; full pipeline green; the sensitivity check against the new tests.

### Tests (for Test design)

- Record the old outputs first, from the old classes with Angular's decorators stubbed (RISC-27's way): badge class, dot and text over every `TONES` key x every kind, plus empty, unknown, `label` and `toneOverride`; timeline order, icon and meta text for fixed events; the notes component's states. Record to `docs/cards/RISC-28-sbs/golden-ref.json`; Build compares the new DOM with it.
- `countryName`: the 12 recorded inputs of RISC-14's record, and the old spec test word for word.
- `dateTime`: Angular's `formatDate` on fixed instants in UTC (the e2e locale and zone), recorded.
- Has-role: sign in as two roles and sign out under a mounted component.
- An acceptance check that existing tests and the recorded files are unchanged.

### Proposed criteria (the person's to agree; the default of the Plan question)

- **AC1** `countryName` gives the old pipe's output for the 12 recorded inputs (`docs/cards/RISC-14-sbs/golden-ref.json`), and the old spec's `countryName` test passes with only the pipe call swapped for the function (as RISC-19 ported the other pipe tests).
- **AC2** The badge draws what the old one drew (element, classes, dot, text) for every input recorded from the old component before Build (`docs/cards/RISC-28-sbs/golden-ref.json`): each status tone in each kind, empty and unknown values, a set label, a tone override, and the dot turned off.
- **AC3** The timeline draws the events newest first, each with the old icon for its type (`info` when unknown), its message and `actor · date` with the date as the old app wrote it (`MMM d, y, HH:mm`, en-US, UTC in the tests).
- **AC4** The notes component behaves as the old one: newest first with avatar, name and date; the old empty message with no notes; no form when read-only; a 2000-character limit and counter; "Add note" disabled when the text is blank or while saving, "Saving…" while saving; adding passes the trimmed text and clears the box.
- **AC5** Has-role shows its content only to a signed-in user whose role is listed, else the alternative content when one is given, and follows sign-in and sign-out without a reload.
- **AC6** The load-state helper reports loading first, then the data, or on failure the app's error message for that failure.
- **AC7** The reference's gates, as `.prime/facts.md` lists them: the new code passes `npm run check` (TypeScript strict and svelte-check, `tsconfig.json`) with no errors or warnings. Not carried over: linting (the reference has none) and coverage (`karma.conf.js` reports it with no threshold).
- **AC8** The existing tests and the recorded files of the side-by-side are unchanged, the existing tests pass, the new tests pass, and the pipeline on the latest commit is green.

AC3 to AC6 hold only if the person takes item 1's default (these four parts on this card).

### Decisions I took myself (SA-3)

- Load state becomes a promise-based helper with a reactive `current`: the new app has no rxjs, and RISC-24's services return promises.
- Has-role becomes a component with snippets: Svelte has no structural directives.
- `dateTime` lives in `format.ts` so RISC-29 (customer list, which also needs the old date formats) can reuse it.
- No fresh reader was available: this run cannot start specialists. I read the design again against the criteria in a later turn (below).

### Second reading against the criteria (the card lead, no fresh reader), and what I did

1. AC1 said "unchanged in substance", which no test can check: now says the old test with only the pipe call swapped, as RISC-19 did.
2. AC2 named a record that did not exist yet: now names the file, made from the old component in Test design and pinned by AC8.
3. Has-role: the old directive reads its role list once, when it starts; a role list changed later is ignored. The new component would follow it. No page changes the list after drawing (all pass literal arrays). Added as a known difference, category proposed: **outside the agreed inputs**.
4. Notes: the old submit does not check `busy` itself; only the disabled button stops it. The design keeps that (the button rule is AC4), so no change.
5. Each criterion maps to a test in "Tests" above; AC7 and AC8 to the pipeline and the diff. No gap found.

Gap: Plan's exit criterion asks for a helper with fresh context. None could be started from this run, so the design was read again by its writer only.

Size after the reading: about 250 new source lines (format 25, badge 45, timeline 35, notes 60, has-role 20, load state 25, exports), under the 400-line limit.

### The person's answer (RISC-Q48, sandeep.kumar, 2026-12-14 09:43 UTC)

All three defaults accepted:

1. Timeline, notes, has-role and load-state are on this card; one pull request of about 250 lines. Card retitled "Badge, country name, timeline, notes, has-role and load-state".
2. Criteria **AC1 to AC8 as written above** are the card's criteria (copied into the card's description on Relay). The three old quirks no page reaches (object-key badge value, unparseable date, has-role list changed after drawing) are **outside the agreed inputs**: kept, untested.
3. Consequence: **contained**; route guards stay the access check. One verifier.

Build starts after RISC-27 is merged (`statusLabel` in `src/lib/format.ts`); Test design goes ahead now.

### Plan exit criteria

- Numbered criteria written by a person: met (RISC-Q48, defaults accepted by the person).
- Design and roadmap committed on `card/RISC-28`: met (this file).
- A helper with fresh context read the design: **not met**. This programme's run gives the card lead no way to start a helper (no "Specialists" line in the brief). The writer's own second reading is above; a fresh reader is a gap the reviewer should cover.
