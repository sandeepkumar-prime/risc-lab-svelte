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

## Test design, the card lead, 2026-12-14

Tests commit `6c325d8` on `card/RISC-28`, before any build. Draft pull request [12](https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/12), linked on the card.

### Side-by-side record of the old components

`docs/cards/RISC-28-sbs/build-ref.mjs` transpiles the reference's `ui.components.ts`, `pipes.ts`, `reference-data.ts` and `workflow.ts` (risc-lab `cba2465`, fresh clone in the scratch folder) with Angular's decorators stubbed (RISC-27's way; the sha256 of each source file is printed). `characterise-ref.mjs` runs the old classes and Angular 15.2.10's own `formatDate` (the lock file's version, installed alone in `.prime/tmp/RISC-28/ngdeps`, with `@angular/compiler` loaded first) under `TZ=UTC`, and writes `golden-ref.json` (blob `6598e1b`):

- badge: 235 input sets: the 27 keys of the old `TONES` table and 11 more values (empty, null, undefined, unknown, `kyc`, `SAR`, mixed case, role and scenario values) in each of the 6 kinds, plus 7 sets with label, tone override, dot off, and no inputs;
- date text: 8 instants (year ends, leap day, offsets `-05:00` and `+05:30`, 1999);
- timeline: 5 sets (every type out of order, unknown type, ties, dates, empty);
- notes: 3 sets (out of order with a newline in the text, one note, empty) and the old inputs' defaults.

Rerun: `node docs/cards/RISC-28-sbs/build-ref.mjs <risc-lab>` then `TZ=UTC node docs/cards/RISC-28-sbs/characterise-ref.mjs <risc-lab> <folder with @angular/common, core, compiler 15.2.10>`.

### Tests per criterion

| AC | Test | What it shows |
|---|---|---|
| AC1 | `src/acceptance/risc-28/AC1-country-name.spec.ts` (Node) | the 12 RISC-14 inputs; the old spec's test with `name.transform(` swapped for `countryName(` |
| AC2 | `AC2-badge.svelte.spec.ts` | host, span classes, dot element and exact text against all 235 recorded sets |
| AC3 | `AC3-timeline.svelte.spec.ts` | the zone is UTC; `dateTime` on the 8 instants; each timeline set's order, icon name and size, message and meta text; the input not reordered |
| AC4 | `AC4-notes.svelte.spec.ts` | list order, avatar (name, 30px), name, date, text; empty state; form defaults; read-only; counter and 2000 limit (typed past it); blank and busy disable; "Saving…"; add passes trimmed text once and clears |
| AC5 | `AC5-has-role.svelte.spec.ts` | signed out, listed, not listed, empty list, with and without the alternative; follows sign-in, sign-out and a change of user; no wrapper element |
| AC6 | `AC6-load-state.svelte.spec.ts` | loading first, then data (also falsy data), five failure kinds give `errorMessage`'s text; an `$effect` sees both states |
| AC7 | observed: the pipeline's Check step (`npm run check`) on the last commit, 0 errors and 0 warnings | |
| AC8 | `tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs` | 98 existing test files pinned by blob hash at base `19bd306`; RISC-14's and this card's records pinned; own tests named after their criterion. The rest is the pipeline |

The tests find the port by path (`import.meta.glob`, `src/acceptance/risc-28/modules.ts`, as RISC-11 and RISC-24 do), so before the build each file fails with "... is missing (the RISC-28 port is not built yet)", not a type error. The contract they assume:

- `src/lib/format.ts`: `countryName(code)`, `dateTime(value)`.
- `src/lib/components/Badge.svelte` (`value`, `kind`, `label`, `dot`, `toneOverride`), `Timeline.svelte` (`events`), `Notes.svelte` (`notes`, `busy`, `readonly`, `placeholder`, `onadd`), `HasRole.svelte` (`roles`, `children`, `fallback`).
- `src/lib/load-state.svelte.ts`: `withLoadState(promise)` with a reactive `current`.

Design change taken here (SA-3): has-role's alternative snippet is named `fallback`, not `else`, because `{#snippet else()}` cannot be written in Svelte markup.

Test set-up change: `vite.config.ts` gets a `client-utc` browser project (Chromium, time zone UTC, locale en-US) for `src/acceptance/risc-28/**/*.svelte.spec.ts`, and the `client` project excludes that folder. The old date text is in the browser's zone, so without it AC3 and AC4 would pass in the pipeline (UTC runner) and fail on a laptop in another zone. Existing tests are not changed; the acceptance checks on `vite.config.ts` still pass (48 of 48).

### Runs before the build

- Local, this worktree: `npm run check` 0 errors, 0 warnings, 433 files; acceptance 48 of 48; the card's 6 test files all fail at their module load for the reason above (58 tests skipped behind the failed `beforeAll`). Logs: `.prime/tmp/RISC-28/td-*.log` in the programme folder.
- Pipeline on the tests commit (red, as it should be): [run 49259260772](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49259260772) on `6c325d8` (pull request 12). Acceptance checks, check, e2e type check, build and build output pass; unit tests fail: 6 test files failed, 56 passed; tests 970 passed, 58 skipped of 1028. The 6 failed files are exactly `src/acceptance/risc-28/`, each at its module load ("... is missing" / "not exported yet"). E2E is not reached while the unit step fails. Log: `.prime/tmp/RISC-28/td-run-failed.log`.

### Sensitivity checks Build must run (on its last commit)

All criteria are new code, so the red run is the first proof. Build also runs, each in a copy, expecting the named test to fail:

1. Badge: drop `toneOverride` from the tone rule -> AC2 "tone override".
2. Badge: always draw the dot -> AC2 "dot off".
3. `countryName`: return the code for empty input -> AC1 `null`, `""`, `undefined`.
4. `dateTime`: use `h:mm` (12-hour) or `MMM dd` -> AC3 date text.
5. Timeline: sort oldest first -> AC3 every-type set.
6. Notes: emit untrimmed text, or leave `busy` out of the disabled rule -> AC4.
7. HasRole: read the user once at mount -> AC5 "follows sign-in".
8. load-state: skip the loading state -> AC6 "loading first".

### Checkpoint (context past half its budget at the end of Test design)

- Learned: the old outputs and dates are recorded; the tests are red for the right reason; the pipeline stops only at the unit step if check, build and acceptance pass (as RISC-24's red run did).
- Decisions: above (UTC project, `fallback` name, glob loading).
- Open: no fresh reader of design or tests (gap). Not yet shown that each test can pass: Build may need to fix a test's harness (never its expected values); say so in the card file if it does. Build waits for RISC-27's merge (`statusLabel` in `src/lib/format.ts`); merge main into `card/RISC-28` first.
- Next step: Build. Write the files of the design, roadmap steps 1 to 5, run check, acceptance, unit and e2e, the sensitivity checks above, pipeline green on pull request 12, mark it ready, move to Ready for review with `--release`.

## Build, part 1 (the card lead, rajat.manik's run, 2026-12-14)

The operator's note for this run: build what does not need `statusLabel` now (roadmap steps 1, 3 and 4), and leave the badge until RISC-27 merges. This changes the order agreed in RISC-Q48 (Build after RISC-27's merge); the criteria are unchanged.

### Commits

- `02b21d0` step 1: `countryName` and `dateTime` in `src/lib/format.ts`. `COUNTRIES` comes through `src/lib/core/reference.ts` (RISC-11's door, one more glob entry and export), not from `core/mock/reference-data.ts` directly: importing that file pulls it under the root type check, where its plain `import { Country }` fails `verbatimModuleSyntax`, and the file's hash is pinned by RISC-8 AC1. `dateTime` builds the text from the `Date`'s local fields (en-US month names, `HH:mm`) instead of `Intl` parts: same output, no locale dependence.
- `3395e57` step 3: `Timeline.svelte`, `Notes.svelte`. **Test harness fix in `AC3-timeline.svelte.spec.ts`** (two `render` calls): `render(Timeline, { events })` became `render(Timeline, { props: { events } })`. `events` is one of Svelte's `mount` options, so `@testing-library/svelte-core` took the object as mount options and the prop never reached the component (an empty `<ol>`). Expected values and assertions unchanged. The AC8 pin covers existing tests and records, not this file; the reviewer should check the diff is only the call shape.
- `71e7c3b` step 4: `HasRole.svelte`, `load-state.svelte.ts`, and `src/lib/index.ts` exports for the built parts (step 5's exports, done here except `Badge`).

### Runs on `71e7c3b`

- Local: `npm run check` 0 errors, 0 warnings (437 files); acceptance 48 of 48; e2e type check and build pass; build output 2 of 2. Card tests: AC1, AC3, AC4, AC5, AC6 pass (44 tests); AC2 fails at module load (`Badge.svelte is missing`, 14 skipped), as expected. Full unit run locally: 997 passed, 17 failed: the AC2 file plus RISC-24's loading-timing tests, which pass alone (16 of 16, 4 of 4): load on this WSL machine, not the change. The pipeline below shows them green.
- Pipeline [run 49349323833](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49349323833) (pull request 12): acceptance, check, e2e type check, build and build output pass; unit tests 1014 passed, 14 skipped of 1028, only `AC2-badge.svelte.spec.ts` failed (Badge missing). E2E not reached while the unit step fails.
- Logs: `.prime/tmp/RISC-28/b-*.log` in the programme folder.

### Sensitivity checks (Test design's list, items 3 to 8), each in place and restored

| # | Fault put in | Caught by |
|---|---|---|
| 3 | `countryName` returns the code for empty input | AC1 `""`, `undefined`, `null`, old spec test |
| 4a | `dateTime` 12-hour | AC3 date text, two timeline sets |
| 4b | `dateTime` with `MMM dd` | AC3 date text, two timeline sets |
| 5 | Timeline oldest first | AC3 three timeline sets |
| 6a | Notes emits untrimmed text | AC4 "adding passes the trimmed text" |
| 6b | Notes leaves `busy` out of the disabled rule | AC4 "while saving" |
| 7 | HasRole reads the user once | AC5 "follows sign-in, sign-out", "comes and goes" |
| 8 | load-state skips the loading state | AC6 three tests |

Items 1 and 2 (badge) wait for the badge.

### Checkpoint

- Done: roadmap steps 1, 3, 4 (and step 5's exports bar `Badge`). AC1, AC3 to AC6 pass locally and in the pipeline; AC7 passes.
- Open: step 2 (`Badge.svelte`, needs `statusLabel` from RISC-27, pull request 11, still open), the badge's exports, sensitivity checks 1 and 2, e2e, pipeline green, pull request 12 ready.
- Merging: once RISC-27 is on main, merge main into `card/RISC-28`. Expect three small conflicts, all import or export lines: `src/lib/core/reference.ts` (keep both: `Country` and RISC-27's status types in the type import), `src/lib/format.ts` (keep both imports: `COUNTRIES` from `./core/reference` and RISC-27's labels; both sides add functions at the end, keep both), `src/lib/index.ts` (one export line from `./format`, with both sides' names). Checked with `git merge-tree` against `origin/card/RISC-27` at this commit.
- Next step: merge, write `Badge.svelte` as the design says, add it to `index.ts`, run check, acceptance, unit, e2e, sensitivity 1 and 2, pipeline green, mark pull request 12 ready, move to Ready for review with `--release`.
- The card stays in Build, blocked on RISC-27's merge, claim released.

### Check, 2026-12-15 (Ripley)

- RISC-27's pull request 11 is still open (card in Ready to verify). The badge still waits; nothing built.
- Main moved to `eaaa682` (RISC-15 merged, pull request 10). `git merge-tree origin/main card/RISC-28` shows one conflict, `src/lib/core/reference.ts`, the type import line only: keep `import type { CaseStatus, Country, Role, User } from './models';`. RISC-15's `CASE_STATUS_LABEL` lines and this card's `COUNTRIES` lines merge cleanly beside each other. Merge main when RISC-27 lands, in one merge with the three conflicts listed above.

## Build, part 2 (the card lead, rajat.manik's run, 2026-12-15)

RISC-27's pull request 11 was merged at 11:07 UTC (main `9946ffe`), so the badge could be built.

### Commits

- `219e46e` merge of main: the three import/export conflicts the checkpoint foresaw, both sides kept (`reference.ts` type import with `Country` and RISC-27's statuses; one `format.ts` import line; one `index.ts` export line from `./format` with `countryName`, `dateTime` and `statusLabel`).
- `392ae00` step 2: `Badge.svelte` as the design says (old `TONES` table in the module script, tone `toneOverride || TONES[value ?? ''] || 'neutral'`, one-line markup, `statusLabel` from `src/lib/format.ts`), and its export in `src/lib/index.ts`.
- `ba6eda3` **test fix in AC8** (`tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs`): the pipeline on `392ae00` failed only there, because main changed 8 pinned existing tests after `19bd306` (RISC-15, RISC-27) and removed one (`src/routes/page.svelte.spec.ts`, RISC-15). Those 8 are re-pinned to main's blobs at `9946ffe`, the removed one dropped. `git diff origin/main HEAD` on those files is empty: this card changes none of them. Every other pin and the records' pins are unchanged. The reviewer should check the diff is only those lines. (RISC-27 met the same drift by comparing with main's tip at test time, `16e53fb`.)

### Sensitivity checks 1 and 2, each in place and restored

| # | Fault put in | Caught by |
|---|---|---|
| 1 | tone rule without `toneOverride` | AC2 "tone override", "tone override, unknown value", "dot off, label and tone override" |
| 2 | dot always drawn | AC2 "dot off", "dot off, label and tone override" |

With part 1's items 3 to 8, all eight planned faults are caught.

### Runs

- Local on `392ae00`: `npm ci` ok; `npm run check` 0 errors, 0 warnings (495 files); the card's 6 files 58 of 58 (AC1 to AC6). Logs `.prime/tmp/RISC-28/b2-*.log` in the programme folder.
- Pipeline on `392ae00` [run 49529784707](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49529784707): failed only at AC8 (the stale pins above). Log `b2-run-failed.log`.
- Pipeline on `ba6eda3` [run 49530186918](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49530186918): **green**. Acceptance 57 of 57; Check (svelte-check) 0 errors, 0 warnings (AC7); e2e type check and build pass; build output 2 of 2; unit 1189 of 1189 in 71 files (AC1 to AC6 among them); e2e 80 of 80. Log `b2-run-green.log`.
- Local on `ba6eda3`: acceptance 57 of 57; e2e type check, build and build output 2 of 2 pass. Full local unit run: 1164 passed, 19 failed, all from load on this WSL machine, not the change: RISC-24's loading-timing tests (15 + 4; they pass in a smaller run, 36 of 36) and AC5's `beforeAll` timing out at 30 s while loading modules (AC5 alone: 6 of 6; in the card-only run: 58 of 58). The pipeline shows all of them green. Local e2e: Playwright's web server did not start within 120 s on this machine; the pipeline's e2e (80 of 80) is the e2e proof.

### Build exit criteria

- Pipeline on the latest commit passes, the acceptance tests unchanged: met (run above; the only test change of this run is AC8's re-pin, described above; AC1 to AC6 untouched).
- Pull request 12 ready for review: done with this move.

## Build, part 3: answer to the blind review (Ripley, rajat.manik's run, 2026-12-15)

The blind reviewer sent the card back from head `382516f` with three tests that miss a planted fault, and two quirks the card calls kept that are not. Each finding, and what I did:

| # | Finding | Answer |
|---|---|---|
| 1 | AC3 "does not reorder" passes with `events.sort` in place: earlier tests already sorted the shared golden array | New `src/acceptance/risc-28/AC3-timeline-input.svelte.spec.ts`: renders a `structuredClone` of the record, and first proves that record is out of order. Fault caught |
| 2 | `getHours` to `getUTCHours` passes: AC3 runs only in UTC, the old pipe wrote local time | New `src/acceptance/risc-28/local-time/AC3-local-time.svelte.spec.ts`, run in two new browser projects in `vite.config.ts` (`client-Pacific/Kiritimati`, UTC+14, and `client-America/New_York`, daylight saving; `client-utc` excludes the folder). Expected text from Angular 15.2.10's own `formatDate` in each zone on the 8 recorded instants: `docs/cards/RISC-28-sbs/golden-local-ref.json`, made by `characterise-local-ref.mjs` (rerun line in its head). Checks `dateTime` and the timeline's meta text. Fault caught in both zones |
| 3 | A counter of `draft.trim().length` passes | New `src/acceptance/risc-28/AC4-notes-counter.svelte.spec.ts`: spaces and new lines at the ends count. Fault caught |
| 4 | Has-role follows a changed role list; the old did not | Fixed to keep the old behaviour, as the person agreed (RISC-Q48 item 2). The old directive reads `this.roles` at each `user$` emission, so the new one tracks `auth.user` and reads `roles` untracked: a list changed after drawing takes effect at the next sign-in or sign-out. Untested, as agreed |
| 5 | An unparseable date gives `NaN` text where the old pipe threw | Not changed; for the person. Throwing would keep the old behaviour, but in Svelte a throw while drawing stops the whole page, where Angular stopped that view. No page reaches it (the mock API writes ISO dates only). My recommendation: keep the `NaN` text and call this one a known difference, not kept |

Tests: the existing AC1 to AC6 files are unchanged; the three new files are added beside them, each test named after its criterion. The new record is a new file; `golden-ref.json` is unchanged (AC8 still pins it).

### Commits

- `5f33f96` the three new tests, the new record and its recorder, the two zone projects.
- `b85bcbe` has-role reads its role list when the user changes.

### Runs

- Local, before the fix commit: the card's browser files 53 of 53 in `client-utc` and both zones; each of the three planted faults, put in and restored, fails exactly the new test named above (1, 4 and 1 failures); `npm run check` 0 errors, 0 warnings (499 files); acceptance 57 of 57; AC5 6 of 6 after the has-role change.
- Pipeline on `b85bcbe` [run 49542546494](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49542546494): **green**. Acceptance 57 of 57; Check 0 errors, 0 warnings (AC7); e2e type check, build, build output 2 of 2; unit 1198 of 1198 in 75 files (the zone projects ran the local-time file, 3 tests each); e2e 80 of 80.

### Build exit criteria

- Pipeline on the latest commit passes, the acceptance tests unchanged: met (run above; the existing acceptance files are untouched, three new ones added).
- Pull request 12 ready for review: it is.

## Build, part 4: answer to the second blind review (Ripley, rajat.manik's run, 2026-12-15)

The blind reviewer sent the card back from head `15d9bea` (run 49543536294 green, part 3's three findings confirmed caught) with two tests that still miss a fault:

| # | Finding | Answer |
|---|---|---|
| 1 | AC8 does not pin the test files RISC-15 and RISC-27 added on main (9946ffe); an edit to two of them passed. `RECORDS` leaves out `golden-local-ref.json` | `tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs`: pins the 20 test files main added (blob hashes at 9946ffe, equal to the branch's); a new test, "AC8 every existing test file is pinned", walks `e2e/`, `src/`, `tests/` and `playwright.config.ts` and fails on any test file not pinned and not the card's own, so a file main adds later cannot slip past; `RECORDS` now holds every record a test compares with (RISC-12 `old.jsonl`, RISC-14, RISC-24, RISC-27 sbs and review, RISC-28 `golden-ref.json` and `golden-local-ref.json`); `OWN_TESTS` lists part 3's three new files. Planted: an edit to `src/lib/format.status-label.spec.ts`, a byte added to `golden-local-ref.json`, a new `e2e/zz-new.spec.ts`: each failed its test (3 of 4 AC8 tests failed), restored |
| 2 | `getMinutes` to `getUTCMinutes` passes: every zone tested is a whole-hour offset | Third local-time project in `vite.config.ts`: `client-Australia/Adelaide` (UTC+9:30, +10:30 in summer). Record: `golden-local-ref.json` gains an `Australia/Adelaide` zone from Angular 15.2.10's own `formatDate` (`TZ=Australia/Adelaide node docs/cards/RISC-28-sbs/characterise-local-ref.mjs <RISC-14-tess/ref>`); the other zones' entries are unchanged. Asia/Kolkata was not used: Node names it `Asia/Calcutta`, so the record's key would not match what Chromium reports. Planted `getUTCMinutes`: both Adelaide tests fail, New York passes, as expected; restored |

The unparseable date (NaN text) stays for the person, as in part 3.

### Commits

- `c2f6d5b` AC8 pins and completeness check, Adelaide project and record.

### Runs (local, on `c2f6d5b`'s tree)

- `node --test tests/acceptance/*.test.mjs`: 58 of 58. `npm run check`: 0 errors, 0 warnings (499 files). `client-Australia/Adelaide`: 3 of 3.
- Pipeline: see the Build done comment.

## Verify, Verify (Tess, first and only verifier), 2026-12-15

Blind check. I did not read the change's source, this card file, the builder's comments, commit bodies, the pull request description, the journal or the builder's scripts. Sources: the card's criteria and sandeep.kumar's answer to RISC-Q48, `.prime/facts.md`, `package.json`, `vite.config.ts`, the CI workflow, the card's tests, the reference app risc-lab cba2465, and my own runs. No `Note:` line was in my brief. Evidence folder (programme folder): `.prime/tmp/RISC-28-tess/` (scripts in `rec/`, results in `out/`).

Verdict: **hold in Verify for a category.** Every criterion holds over the agreed inputs; the side-by-side found two groups of differences the change causes that no answer covers. One question to the person.

### Pipeline

- Head f1865191: CI run 49581664975, success (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49581664975). `svelte-check found 0 errors and 0 warnings`; unit 76 files, 1201 tests passed; e2e 80 passed; acceptance file checks 58 and 2 passed.
- Red run on the test commit 6c325d8: run 49259260772, failure; the six new files AC1 to AC6 failed, the rest passed (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49259260772).
- Acceptance tests changed after Test design: AC3-timeline now passes `events` under `props` (a top-level `events` is a Svelte mount option, so the old call passed no events); AC8's pin list follows main's merge; new files added. Nothing weakened.

### Criteria

| AC | Tests (CI run 49581664975) | Result | My own check |
|---|---|---|---|
| AC1 | AC1-country-name.spec.ts, 14 | pass | old pipe vs new over 61 inputs (45 codes, lower case, empty, null, undefined, unknown, padded): 0 differ, 5 zones |
| AC2 | AC2-badge.svelte.spec.ts, 14 | pass | 7 kinds (6 + unset) x 61 values (27 tone keys, every label key incl. role and scenario, edge values) + 11 input sets = 438 badges, full markup: 0 differ |
| AC3 | AC3-timeline, AC3-timeline-input, local-time AC3 (3 zones) | pass | 5 timelines, 32 dates, 5 zones: 0 differ in UTC; outside UTC one input differs (difference A) |
| AC4 | AC4-notes, AC4-notes-counter | pass | 8 list renders x 5 zones and a 12-step form script: behaviour identical; markup-only difference B; date-only input as A |
| AC5 | AC5-has-role, 6 | pass | my port of the old directive passes the same tests; 4 mutants killed |
| AC6 | AC6-load-state, 4 | pass | 4 mutants killed |
| AC7 | CI step Check | pass | log: 0 errors, 0 warnings |
| AC8 | RISC-28-AC8 node test, whole suite | pass | 133 test, e2e, helper and side-by-side files on main: 0 changed at head; RISC-14's record unchanged; this card's record unchanged since 6c325d8 |

### Side-by-side (main's reference app against head)

Old: risc-lab cba2465 in Karma, Node 18, Chromium, my own recorder spec (`rec/old-record.spec.ts`), TZ = UTC, Pacific/Kiritimati, America/New_York, Australia/Adelaide, Asia/Kathmandu. New: head in Vitest browser mode, Chromium, en-US, the same five zones (`rec/new-record.svelte.spec.ts`). Compared: the element tree under each host (tag, sorted classes, attributes, normalised style, text with whitespace runs collapsed), notes form state after each step, the emitted values, input arrays left unchanged. Normalised: Angular's `_ng*` and `ng-reflect-*` attributes, `ng-*` and `svelte-*` classes, whitespace-only text nodes. Then masked only to group B: attributes on `app-*` hosts, `novalidate`, trailing space at the end of an element's text.

- **A. Date-only value outside UTC** (AC3, AC4 date text). Input `2024-07-04`: old writes `Jul 4, 2024, 00:00` in every zone (Angular reads a date-only string as local midnight); new writes UTC midnight in local time: `Jul 3, 2024, 20:00` (New York), `Jul 4, 2024, 14:00` (Kiritimati), `09:30` (Adelaide), `05:45` (Kathmandu). Direction: different. Reach: API only: every date the app's data gives these components is a full timestamp from `toISOString()` (mock-api.ts, seed.ts). No test notices it: my mutant that parses date-only as UTC survived. Same in UTC.
- **B. Markup only, notes** (AC4). The form has no `novalidate` (Angular's forms module adds it); the icon host lacks `name="send"` and the empty-state host lacks `icon`, `title`, `message` attributes (Angular wrote static attributes onto component hosts); the button text ends " Add note" not " Add note ". No visible or behavioural change: the textarea's limit stops typing at 2000, so browser validation never fires.
- Everything else: 0 differences.

Instrument: I replayed every input of the committed records (`docs/cards/RISC-28-sbs/golden-ref.json`, RISC-14's countryName entries) through the old app with my own spec and compared value for value (parsed JSON, classes sorted; not raw bytes, as the record's writer is not mine): 253 entries, 0 differ.

### Sensitivity

Reference port: my own Svelte port of the old badge, timeline, notes, has-role, load-state, countryName and date text, written from risc-lab cba2465 (`port/`). The card's 70 tests pass on it. 39 single-fault mutants of the port, run against the criterion's own test files (`rec/mutants.json`, `out/mut-*.json`): 38 killed, 1 survived (date-only parsed as UTC: difference A). Undoing the change (new files removed at head) fails every new test file.

### Gaps and notes

- The card's badge record holds the 27 tone keys only; role and scenario label keys are not in it. My sweep covered them: 0 differ.
- In a mutant run under load, AC5's setup timed out once (30 s hook timeout); unrelated to the mutant, it passed elsewhere.
- I pushed this section only; it starts a new pipeline run on a docs-only commit.

## Build, part 5: narrow the AC8 pin test per RISC-Q60 (Ripley, hardayal's run, 2026-12-16)

The person answered RISC-Q60 (asked on RISC-29) with (a): RISC-28 back to Build before merge, so its unchanged-tests test pins only files that existed at its base and neither later cards' new test files nor their changes to `playwright.config.ts` fail it. RISC-Q58 was answered with its defaults (difference A outside the agreed inputs, kept and untested; difference B accepted as markup only), so nothing else changes.

Change, in `tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs` only:

- Removed the test "AC8 every existing test file is pinned" (part 4's walk, which failed on any test file not in the list, so on every later card's).
- Removed `playwright.config.ts` from the pin list. This card does not change it (`git diff --stat 9946ffe HEAD`); RISC-29 does.
- The other 116 pins, `RECORDS` and the own-tests check are unchanged. No existing test changed.

Base: `git merge-base HEAD main` is 9946ffe (main has not moved). The 117 pinned paths before this change were exactly the 117 test files at 9946ffe selected as the walk selected them (`git ls-tree -r 9946ffe`, compared by `.prime/tmp/RISC-28/base-check.mjs`: none missing, none extra), so part 4's coverage of the base holds; only files added after the base go unpinned.

Sensitivity (local, in the worktree, restored after): with RISC-29's `playwright.config.ts` and `tests/acceptance/RISC-29-AC6-tests-unchanged.test.mjs` in place, AC8 passes 3 of 3; with a newline also added to the pinned `e2e/risc-15-routes.spec.ts`, "AC8 the existing tests are unchanged" fails naming that file.

Exit criterion "the acceptance tests unchanged": AC8's test changed by the person's decision RISC-Q60 (a), the only change; AC1 to AC7 tests are unchanged.

Pipeline on `98b0b00` (the test change): run 49740969538, success (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49740969538). Acceptance checks 57 of 57 (58 before, less the removed walk test), the three AC8 tests pass; svelte-check 0 errors and 0 warnings; unit 76 files, 1201 tests; e2e 80 passed; build output 2 of 2. Pull request 12 is ready for review and mergeable. This docs-only commit starts one more run.


## Verify, Verify (Tess, verifier 1 of 1), 2026-12-16

Source-blind: I read the card's description and the person's answered questions (RISC-Q48, RISC-Q58) only, the build files, the tests and `.prime/facts.md`; not the change's source, this file's earlier sections, the commit bodies, the pull request text or the builder's folder. No `Note:` line was in my brief. Evidence and harness: `docs/cards/RISC-28-verify-tess/`.

Verified commit: `a93cddf` (head of pull request #12, contains main `9946ffe`). Pipeline on it: run 49741724989, success (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49741724989). Red run: 49259260772 on the test commit `6c325d8` (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49259260772): Unit tests failed, the six files AC1 to AC6 failing, 56 others passing.

### Per criterion

| Criterion | Test (run 49741724989) | Result | Red run 49259260772 | Sensitivity (my mutants) |
|---|---|---|---|---|
| AC1 | `src/acceptance/risc-28/AC1-country-name.spec.ts` (14 tests) | pass | file failed | 3 of 3 killed |
| AC2 | `AC2-badge.svelte.spec.ts` (14) | pass | file failed | 4 of 4 killed |
| AC3 | `AC3-timeline.svelte.spec.ts` (8), `AC3-timeline-input.svelte.spec.ts` (2), `local-time/AC3-local-time.svelte.spec.ts` (3 in each of 3 zones) | pass | timeline file failed | 6 of 6 killed (one equivalent set aside) |
| AC4 | `AC4-notes.svelte.spec.ts` (12), `AC4-notes-counter.svelte.spec.ts` (1) | pass | notes file failed | 10 of 10 killed |
| AC5 | `AC5-has-role.svelte.spec.ts` (6) | pass | file failed | 4 of 4 killed |
| AC6 | `AC6-load-state.svelte.spec.ts` (4) | pass | file failed | 3 of 3 killed |
| AC7 | pipeline step Check, `npm run check`: "svelte-check found 0 errors and 0 warnings", core `tsc` clean | pass | (not a new test) | type error killed; a warning alone is not (see Gaps) |
| AC8 | `tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs` (3 tests, in "Acceptance checks", 57 of 57 pass) | pass | (added later) | 4 of 4 killed |

Whole run 49741724989: 76 unit files, 1201 tests passed; 80 e2e passed; build and e2e type check passed. My own rerun of `npm run check` and `npm run test:unit` on a fresh clone of `a93cddf` (Node 26, Playwright image 1.65.2) agreed: 0 errors and 0 warnings, 76 files passed. That rerun is a control, not the proof.

AC8 by my own path as well: `git diff --name-status origin/main...a93cddf` modifies only `src/lib/core/reference.ts`, `src/lib/format.ts`, `src/lib/index.ts` and `vite.config.ts`; every other path is added. No existing test file and no recorded side-by-side file (`docs/cards/RISC-14-sbs/`) is changed.

### Side-by-side, old against new

Old: risc-lab `cba2465`, its own components and pipes under Angular 15.2 in Karma (Node 18.20.8, Chromium 130), driven by my spec `old-zz-sbs.spec.ts`. As a control, the old app's own 209 specs passed in the same container. New: `a93cddf` in Vitest browser mode (Chromium, Playwright 1.65), driven by `new-zz-sbs.svelte.spec.ts`. Both sides read one generated input file (`gen-inputs.mjs`, enumerating the old app's own tables) and write a canonical DOM (`ser.ts`). Each was run in 7 time zones: UTC, Pacific/Kiritimati, America/New_York, Australia/Adelaide, Asia/Kolkata, America/St_Johns and Europe/London, all with locale en-US.

Inputs per zone: 55 country inputs (every code in the old table, plus empty, null, undefined, lower case, padded and unknown); 384 badges (every tone key and every label key of the old tables plus 19 odd values, null and undefined, each in all 6 kinds, plus 30 label, tone-override and dot-off combinations); 28 instants (daylight-saving edges, half-hour zones, offsets, year ends); 5 timelines (every type, unknown types, ties, whitespace, empty); 4 note lists, each drawn with and without read-only; the notes form through 13 steps (typing, blank, 2000 characters, busy, click while busy, add, Enter-submit, blank submit, placeholder, read-only later), comparing DOM, box value, button state and what was added; has-role over 6 role lists, with and without the alternative, through 9 sign-in and sign-out steps; 22 load-state cases (8 data values, 14 failures).

Result, the same in every zone: country, dateTime, badge (384 of 384), timeline, note lists and has-role are the same. The notes form agrees in value, disabled state and the text passed on at every step. Its markup differs only in the groups below.

| Group | Example | Category | Direction, source, reach |
|---|---|---|---|
| Framework attributes the old app's form library added: `novalidate`, the classes `ng-pristine`/`ng-dirty`/`ng-untouched`/`ng-valid`/`ng-submitted`; static `name` on the inner icon, `icon`/`title`/`message` on the empty-state tag; one trailing space in the button text | `<form class="ng-pristine ng-untouched ng-valid notes__form" novalidate>` against `<form class="notes__form">` | accepted by the person, RISC-Q58 item 2 ("markup only") | different; platform; user-reachable markup with nothing visible. No stylesheet rule or code in the old or the new app matches `.ng-*` (searched). |
| Whitespace-only text between elements (the old framework strips them) | `<span class="timeline__icon">…</span>" "<div>` | inside the same "markup only" group | Checked under the app's own `src/app.css`: removing them changes neither the visible text nor any element's box in any timeline or notes view (13 of 13, `new-zz-ws.svelte.spec.ts`) |

Masks, listed: comments and Angular's `_ngcontent`/`_nghost`/`ng-reflect`/`ng-version` attributes; Svelte's `svelte-*` scoping classes (71 a zone, all inside existing icon markup); empty text nodes (Svelte's block anchors, 2506). With only those masks the raw comparison shows the groups above and nothing else (`compare-raw.txt`; `compare-accepted.txt` adds the accepted groups).

Not this change: with one failure input, a 401 whose status text is empty, the old error object reports "Unknown Error" (Angular's `HttpErrorResponse` fills in an empty status text) and the new one "" (its `HttpError` keeps it). `withLoadState` hands both to the app's own `errorMessage` unchanged, which AC6 asks for. The difference lies in the error objects I built for each side, which are code from an earlier card. A date given without a time is outside the agreed inputs (RISC-Q58 item 1), so I did not sweep it.

### Sensitivity

This is a reference port of my own, written from the old source only (`port/` in my scratch folder, recipes in `mutate.mjs`). With it in place of the change's six modules, every card test passes. Results of the single-fault mutants are in `mut-result.txt` and `mut2-result.txt`:
- 30 mutants killed, each by a test of its own criterion. The "unknown type draws icon help" mutant is equivalent, because the existing Icon draws `info` for any unknown name; I set it aside and replaced it with "unknown type draws alert", which was killed.
- Undoing the change (the new modules removed, `format.ts` as on main) fails 11 test lines.
- AC8: an existing unit test, an existing e2e test, the RISC-14 record and the RISC-28 badge record, each changed alone, were all killed.
- AC7 on head itself: a type error appended to Badge makes `npm run check` exit 1. A warning alone (an `<img>` without `alt`) gives "0 errors and 1 warning" with exit 0. My port's own Badge had one type error of its own under check, which does not touch the head result.

### Gaps

- AC7's "no warnings" holds on `a93cddf`: the pipeline's log reads 0 warnings. But `npm run check` exits 0 on a warning, so a later warning would leave the pipeline green. This concerns the project's check script, not this card's code, and I name it in the accept question.
- Tooling: `bin/prime-sensitivity` would not start on this host (CRLF line endings), so I ran the mutants with my own script (`mutate.mjs`). Per SA-3, no question asked.

Verdict: every criterion holds on the latest code commit. The side-by-side agrees apart from the accepted markup group, and the sensitivity check is done. Offered for accept.
