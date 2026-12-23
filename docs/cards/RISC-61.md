# RISC-61: Admin, user management

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

### In one paragraph

Readiness verdict: **mitigate first**, and the mitigation is this card's own Test design (commit the reference's
specs for the page before building it). One slice: replace the `/admin` placeholder with the reference's "Users &
roles" page and put the admin area's header and three tabs over `/admin`, `/admin/audit` and `/admin/system`. The
role guard the card names is already on main (RISC-15) and passes the reference's specs. Of the nine reference
checks for `/admin`, nine pass on the old app and two (the guard) on the new. The old page has one behaviour that
needs a person's decision: after a failed save it keeps showing the value that was not saved.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit with Svelte 5, repository root, branch `card/RISC-61` from main `edc88bd`.
- Reference (read only): `risc-lab` `cba2465`, `src/app/features/admin/user-management.component.ts` (132 lines),
  `admin-layout.component.ts` (15), `admin.module.ts` (26); `AdminService.users` and `updateUser` in
  `core/services/compliance.service.ts`. Read from a fresh GitHub clone in the scratch folder: this session may not
  run git in the person's own `risc-lab` checkout.

### Baseline (before the change)

- Pipeline on main `edc88bd`, the commit this branch starts from, success:
  https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50952902031
  - acceptance (node) 182, build output 2, unit (Vitest) 2385 in 126 files, all passing;
  - e2e 116 + 85 + 16 + 19 + 15 = 251 passing (the five Playwright configs of `npm run test:e2e`).
- I ran `npm ci` and `npm run build` here; I did not rerun the suites on this machine.

### Commands (the new app's own)

`node --test tests/acceptance/*.test.mjs`; `npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`. Node 24 (`.nvmrc`), as
`.github/workflows/ci.yml` runs them.

### Change map

- Lands in:
  - `src/routes/(app)/admin/+layout.svelte` (new): page header "Administration", its subtitle, and the nav
    "Administration sections" with three tabs. `screening/+layout.svelte` (RISC-56) is the pattern: "Users & roles"
    active only on exactly `/admin`.
  - `src/routes/(app)/admin/+page.svelte`: the page (replaces the placeholder); title `Administration · RiskGuard`.
  - A pure helper beside it for the permission matrix, role short names and messages, as `case-create.ts` does.
  - `src/lib/core/services/admin.ts` (new): `users()` = `GET /api/users`, `updateUser(id, patch)` =
    `PATCH /api/users/:id`. RISC-62 adds the audit read to it.
  - `e2e/admin.spec.ts`: the reference's file, byte-identical. Only its five "Users & roles" specs are this card's.
  - `playwright.pages.config.ts`: a list and projects of its own, as earlier cards did (their acceptance tests pin
    their lists). `playwright.config.ts`: `admin.spec.ts` joins `testIgnore`; its `deferredSpecs` is pinned by
    RISC-15's test and stays.
- Already on main, not to rebuild: `admin/+layout.ts` (guard: compliance officer and admin), `nav.ts`, the mock
  back end's two routes with the admin-only and "own account" checks, `Avatar`, `Badge` (kind `role`), `Icon`,
  `ErrorState`, `Skeleton`, `PageHeader`, `confirm`, `toast`, `relativeTime`, `ROLE_LABEL`, and the styles
  (`switch`, `matrix`, `cell-entity`, `grid--2-1`, `is-muted`, `banner--info`).
- Not `referenceData.users()`: it caches the list for the session. The old page read `/api/users` afresh each time.
- Entry points: the sidebar's "Administration" link, the three tabs, a typed address. What runs it: the static build
  under `vite preview` (pipeline) or any static host; no job or scheduler.
- On success a write changes the user in the mock database (`localStorage`), adds a `USER_UPDATED` audit entry and
  toasts "User updated". On failure nothing is stored, and the request layer toasts "Action failed" or "Not
  permitted".
- `/admin/audit` and `/admin/system` stay placeholders, now under the shared header and tabs. Their smoke and phone
  rows would then pass with no page behind them, so this card must not claim them: they are RISC-62's.

### Side by side

Old build of `cba2465` and new build of `edc88bd`, both served statically; Chromium, en-US, UTC. Config, probe and
result: `docs/cards/RISC-61-sbs/`. Nine inputs (the reference's own checks), seven differences, one group: the page
is not built.

| Reference check | Old | New |
|---|---|---|
| `admin.spec.ts` Users & roles: admins see every user with editable roles, except their own | pass | fail: no heading |
| Users & roles: compliance officers get a read-only view | pass | fail: no banner |
| Users & roles: promoting a user changes what they can access | pass | fail: no role select |
| Users & roles: deactivating a user needs confirmation and blocks their sign-in | pass | fail: no switch |
| Users & roles: reactivating a user restores access | pass | fail: no switch |
| `resilience.spec.ts` smoke row `/admin` | pass | fail: no heading |
| `mobile.spec.ts` row `/admin` | pass | fail: no heading |
| `shell-navigation.spec.ts` investigator to `/admin` is redirected | pass | pass |
| `shell-navigation.spec.ts` analyst to `/admin/audit` is redirected | pass | pass |

The other eleven `admin.spec.ts` specs are RISC-62's. "Every sidebar link opens its page" needs dashboard, SAR and
rules pages too, so it stays deferred.

What the old page does where no reference spec looks (probe on the old app only):

- **Failed save.** With every write failing, the role select stayed on "Investigator" while the stored role was
  still analyst; the switch stayed on after a failed reactivation, and off after a failed deactivation. The row's
  muted style did not change. The toast "Action failed" shows. The code tries to put the rows back
  (`this.users = [...this.users]`), but the row objects are the same, so nothing is redrawn.
- Failed load: "Could not load data", the message and "Try again" in the table's place, no toast, the matrix still
  shown; "Try again" loads the eight rows.
- Loading: skeleton in the table's place, the matrix shown at once.
- One save in flight disables that row's select and switch only. A second save on another row frees the first row
  early (one `busyId`). Both saves landed.
- Role options in order: L1 Analyst, Investigator, Compliance Officer, Administrator. "You" marks the signed-in
  user, in the officer's view too.

### Change readiness

`prime:change-readiness --intent`: **mitigate first**, "no test imports the touched code and no load or smoke check
covers its deployables" (card in `~/.readiness/risc-lab-svelte/changes/`). Partly a false alarm: the script does not
count black-box specs, and RISC-11's and RISC-15's cover the address, the guard and the title. It is right about the
page itself. The mitigation is the seven failing checks above, committed first. No codebase assessment of the target
exists, so there is no area opinion.

### Other repositories and cards

- `risc-lab`: the reference, read only; nothing there changes.
- RISC-57 and RISC-60 have unmerged edits to `playwright.pages.config.ts`, and RISC-60 to `playwright.config.ts`:
  text conflicts, resolved by whichever merges later. I did not check RISC-55's or RISC-58's branches.
- RISC-62 needs this card's layout and service. Its link to this card says so only in its label; it is not a
  `blocks` link, so Relay does not hold RISC-62 back.

### INVEST and size

- Independent: yes; every building block is on main.
- Negotiable: the design is open; behaviour is fixed by the reference.
- Valuable: an administrator can manage roles and access without RISC-62.
- Estimable: yes; the reference is 173 lines including the layout and module. My guess is 200 to 250 lines of source.
- Small enough: one pull request.
- Testable: the seven failing checks, plus unit tests for the states they do not reach.

One slice a person can try. No separate card: RISC-62 already exists.

### Decisions a person will need (Plan)

1. Criteria: the person's, with Plan's draft as the proposal.
2. After a failed save, does the page go back to the stored value, or keep showing the unsaved one as the old page
   does? Proposed default: **go back to the stored value**. The old code meant to, and showing access that was not
   granted is misleading on this page. It would be a recorded difference from the old app.
3. "Mitigate first": go ahead with the reference's specs committed before the build? Proposed default: yes.

For the person, not a blocker: turn the RISC-62 link into `blocks`
(`relay card link RISC-61 --blocks RISC-62`).

Budget: $40 on the card. RISC-52, a similar page, was estimated at $15 to $25; I expect no more here.

### Exit criteria

- Branch exists and is linked from the card: `card/RISC-61`, pushed.
- Folder and test command: above. Passing tests before the change: above.
- One slice a person can try: yes.

### Checkpoint

- Why: the context hook reported about 153k of 300k tokens and asked for a stop at this stage boundary.
- Learned: everything above. Decided: nothing beyond the proposed defaults; no code changed.
- Open: the three decisions above, for Plan's one question.
- Next step: Plan. Write the design from the change map, have a fresh reader check it, then ask the one question.
- Waits on: no card.
- Worktree and clones: `.prime/tmp/RISC-61/work` (this branch), `ref` (reference, built), `sbs` (side by side).

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. Nothing
covers the criteria, the known differences or the consequence mark, so they are one question with three items.
Assess's third decision ("mitigate first": specs before the build) is not asked: Test design requires it anyway.

### Known differences (proposed category for each)

1. **After a failed save** the old page keeps showing the role or switch position that was not saved. Proposed:
   intended difference, the new page goes back to the stored value. Same toast, same requests, nothing stored either
   way. The alternative is to keep today's behaviour.
2. The "Audit trail" and "System & mock API" tabs open RISC-62's placeholders, under this card's header and tabs.
   Proposed: intended, until RISC-62.

Not run here: `admin.spec.ts`'s other eleven tests and the smoke and phone rows of `/admin/audit` and
`/admin/system` (RISC-62), and "every sidebar link opens its page" (needs pages other cards build).

Kept as the old page has it, so not differences: a save on a second row frees the first row's controls early; the
note under the matrix names `*appHasRole`, an Angular term (the text is copied word for word).

### Proposed criteria (the default of the question)

- AC1 The old app's five "Users & roles" end-to-end tests (`e2e/admin.spec.ts`, copied byte-identical) pass on the
  new app; the file's other tests stay deferred by title for RISC-62.
- AC2 The old app's `/admin` smoke row (`resilience.spec.ts`), its `/admin` phone-layout row (`mobile.spec.ts`) and
  its two redirects of an investigator from `/admin` and an analyst from `/admin/audit` (`shell-navigation.spec.ts`)
  pass unchanged.
- AC3 The permission matrix, the role names, order and short names, the read-only banner, the deactivation question
  and the three "User updated" messages equal the old code's, shown by unit tests written from the old code.
- AC4 The page behaves as the old component does: it reads the users afresh each time it opens; a role change sends
  only the role, and a switch only the active flag, for that user; a cancelled deactivation sends nothing and leaves
  the switch on; the row being saved is disabled; the signed-in user is marked "You" and cannot be changed; a failed
  load shows its message and "Try again" with the matrix still there; a failed save shows the error toast, stores
  nothing and frees the row. What the failed row's control then shows is Known difference 1, tested as answered.
- AC5 Reference gates: strict type checking (`npm run check`, `npm run typecheck:e2e`), the 4 kB component style
  budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`) and the 1.5 MB first-load budget
  (`e2e/risc-15-budget.spec.ts`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained. The page changes who may sign in and do what, but only in the in-browser mock back
end, which already enforces the rules; no real accounts, data, money or other teams' code.

### Design

- `src/lib/core/services/admin.ts`: `admin = { users(), updateUser(id, patch) }` through `api`: GET `/api/users`,
  PATCH `/api/users/<id>` with the patch as body (`Partial<Pick<User, 'role' | 'active' | 'team'>>`, the old type).
  RISC-62 adds the audit read.
- `src/routes/(app)/admin/user-management.ts`, pure, no Svelte, from the old lines: `ROLES` (the keys of
  `ROLE_LABEL`, in order), `ROLE_SHORT`, `PERMISSIONS`, `READ_ONLY_BANNER`, `deactivatePrompt(user)`,
  `roleMessage(user, role)`, `activeMessage(user, active)`. The note under the matrix holds a `<code>` element, so it
  stays in the template (finding 1).
- `src/routes/(app)/admin/+layout.svelte`: `screening/+layout.svelte`'s shape. PageHeader "Administration" with the old
  subtitle; nav "Administration sections": Users & roles (`users`, active only on exactly `/admin`), Audit trail
  (`list`), System & mock API (`database`). No `<title>`: each child keeps its own. The guard in `+layout.ts` is
  untouched.
- `src/routes/(app)/admin/+page.svelte`: title `Administration · RiskGuard`; `$state` `users` (null until loaded),
  `error`, `busyId`; `isAdmin` and `me` derived from `auth`. Old template on the shared components, styles from
  `app.css` only.
  - `load()` clears the error and calls `admin.users()`; a failure sets `errorMessage(err)`.
  - The select and the checkbox are one-way (`value`, `checked`) with `onchange`, not bound: the stored user stays
    the only state.
  - `apply(user, patch, message, restore)`: sets `busyId`, sends, and on success replaces the row, clears `busyId` and
    toasts. On failure it clears `busyId` and runs `restore`, which writes the stored value, read from `users`
    at that moment (finding 2), back to the control itself. Replacing the array does not do it: the value Svelte tracks has not changed, so it leaves the DOM alone
    (the same trap as the old code). If the person keeps today's behaviour, `restore` is left out.
  - Switching off asks first; Cancel sets the box back to checked and sends nothing.
- `playwright.pages.config.ts`: list `userManagementSpecs` (AC1's five titles, the `/admin` smoke and phone rows) and
  projects `admin-users-desktop` (`admin.spec.ts`, `resilience.spec.ts`) and `admin-users-phone`
  (`ref-mobile.spec.ts`), each with that list as its grep. `playwright.config.ts`: `'**/admin.spec.ts'` joins the
  desktop `testIgnore`. AC2's redirects already run in the main config.
- `e2e/admin.spec.ts`: the reference's, byte-identical (blob hash checked).

Size: service 12, helper 40, layout 25, page 130, config 25 lines: about 230, tests excluded.

### Roadmap (tasks, also on the card)

1. Test design: copy `e2e/admin.spec.ts`; config list and projects; acceptance tests `RISC-61-AC1`, `-AC2`, `-AC5`,
   `-AC6` in `tests/acceptance/`; `src/acceptance/risc-61/AC3-user-management-rules.spec.ts` and
   `AC4-page-behaviour.svelte.spec.ts`; pushed failing, draft pull request linked.
2. Service `admin.ts` and helper `user-management.ts`: AC3 passes.
3. Area layout with header and tabs; `/admin/audit` and `/admin/system` keep their titles.
4. The page: table, role select, switch with its question, failed load and failed save, matrix: AC1, AC2, AC4 pass.
5. Sensitivity check, side by side again, pipeline green on the last commit, pull request ready.

### Second read of the design

No fresh reader was available: this run's brief lists no specialists, and I cannot start other agents. I read the
design again myself against AC1 to AC6, the old component and Assess's probe. That is weaker than a fresh reader, so
that exit criterion is met only by this stand-in.

1. The note under the matrix has a `<code>` element, so a text constant could not hold it. Resolved: it stays in the
   template; AC4's page test compares its text with the old one.
2. A row can be freed while its first save is still in flight (kept behaviour), so a user captured when that save
   began may be out of date when it fails. Resolved: `restore` reads the current `users`.
3. AC3's helper tests alone would not show that the page uses the helper. Resolved: AC4's page test also reads the
   rendered banner, the options in order, the matrix ticks, the question and the toasts.
4. `/admin$` in the smoke and phone titles must not also select `/admin/audit` or `/admin/system`. Resolved: AC1's and
   AC2's file checks assert that RISC-62's eleven tests and four rows are not selected.
5. A save refused because the session ended (401) goes to sign-in with no toast, on every page. That is the shared
   request layer (RISC-11), as in the old app; AC4's "error toast" is about the other failures.
6. The old list rebuilt a row after a successful save; the new one, keyed by user id, updates it in place. I have not
   checked whether keyboard focus then differs. Task 5's side by side checks it; a difference goes to the person.

### Checkpoint (Plan, waiting for the answer)

- Done: design, roadmap, second read; tasks on the card. No code changed.
- Open: one question (criteria with Known difference 2, Known difference 1, consequence mark).
- Next step: on the answer, record it here with the `Consequence:` line, adjust AC4's failed-save test and `restore` if
  item 2 is answered otherwise, finish Plan and go on to Test design, task 1.
- Waits on: a person's answer; no card.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-22, after the answer

Answer to RISC-Q125 (sandeep.kumar, 2026-12-22, on the card):

1. Criteria: AC1 to AC6 as written above. They are now the person's.
2. After a failed save: **keep today's behaviour**. The new page keeps showing the role or switch position that was
   not saved, as the old page does. So Known difference 1 is not a difference, and AC4's test asserts the unsaved value.
3. Contained, one verifier.

Consequence: contained (only the in-browser mock back end's users change; no real accounts, data, money or other teams' code)

### Design, changed by the answer (replaces the lines above that it contradicts)

- `apply(user, patch, message)` has no `restore`. On failure it clears `busyId` and nothing else. Finding 2 falls away.
- `users` is `$state.raw` and the rows are keyed by the user **object**, not by id. The old list has no `trackBy`, so
  Angular keeps a row while its object is the same and rebuilds it when a save returns a new one. That matters once
  the unsaved value stays: after a failed role change and then a successful switch on the same row, the old page shows
  the stored role again, because the row is rebuilt. Keyed by id, the new page would go on showing the unsaved role.
- This also answers finding 6: the row is rebuilt after a successful save, as in the old app. Task 5's side by side
  covers both sequences.

### Exit criteria

- Numbered criteria by a person: the answer above, on the card.
- Design and roadmap committed: this section and the one before; tasks 1 to 5 on the card.
- Fresh reader: not met. No helper was available (no specialists in the brief). The stand-in is the author's second
  read, plus this session's reading of the design against the old component, which found the row key fault above.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

Tests committed before any build: `e4ad9aa`. Main (RISC-57) then merged in: `b8092c6`; one conflict, in
`playwright.pages.config.ts`, both sides kept. Draft pull request:
https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/29

| Criterion | Test | Proof |
|---|---|---|
| AC1 | `tests/acceptance/RISC-61-AC1-users-and-roles-specs.test.mjs` (5): `e2e/admin.spec.ts` is the old file (blob `e78383a2`); project `admin-users-desktop` takes its five "Users & roles" tests, none of the other eleven | file checks pass now; the five run in the pipeline's E2E step |
| AC2 | `tests/acceptance/RISC-61-AC2-smoke-phone-redirect-specs.test.mjs` (4): the three old files unchanged; the `/admin` smoke and phone rows selected, not audit's or system's; the redirects run in the main config | same |
| AC3 | `src/acceptance/risc-61/AC3-user-management-rules.spec.ts` (5) | unit step |
| AC4 | `src/acceptance/risc-61/AC4-page-behaviour.svelte.spec.ts` (14), rendered over the mock back end | unit step |
| AC5 | `tests/acceptance/RISC-61-AC5-reference-gates.test.mjs` (3): the gates are pipeline steps | the steps themselves |
| AC6 | `tests/acceptance/RISC-61-AC6-tests-unchanged.test.mjs` (2) | the pipeline on the final commit |

### The red run

https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51063219360 on `b8092c6`. Every step up to Unit
passes. Unit fails on 19 tests, all this card's: AC3's 5 (`user-management.ts` is missing), AC4's 14 (13 time out
waiting for content the placeholder does not have; the layout file is missing for one). The E2E step is skipped after
that, so the AC1 and AC2 browser tests have no red run in the pipeline; Assess's side by side shows the seven failing
on the placeholder (the two redirects passed already).

### Each test can pass

I wrote a throwaway draft of the page, ran the tests on it, and took it out of the branch before committing. On the
draft: 19 of 19 unit tests; the nine old-app checks (five Users & roles, smoke, phone, two redirects) on its build;
`npm run check` with no errors. So a draft existed before the tests were committed; no build is on the branch.

The first run found one fault in a test, a missing element type in AC4's matrix test, fixed before the commit.

### After a failed save: old and new compared

`docs/cards/RISC-61-sbs/probe2.ts`, old build of `cba2465` and the draft's build. Three sequences, seven values
compared as printed, no differences:

| Sequence | Old | Draft |
|---|---|---|
| Role change fails, then the same row's switch is saved | stored role shown again (`analyst`), switch off, two muted rows | same |
| Role change fails, then another row is saved | the failed row still shows `investigator`; the other `admin` | same |
| Keyboard focus after a saved change; after a failed one | lost to the page; stays on the select | same |

This confirms the plan's row key (the user object, not the id) and settles finding 6. `probe.ts` (texts, failed load,
slow save) has not been run on the new app yet: task 5.

### Sensitivity check Build must run

In a scratch copy, one change at a time; the named AC4 test must fail:

1. Key the rows by `u.id`: "the unsaved role stays while another row saves, and gives way...".
2. Put the stored value back after a failed save: "a failed role change..." and "a failed switch...".
3. Drop `input.checked = true` after Cancel: "switching off asks first...".
4. Leave `busyId` set after a failure: "a failed role change...".
5. Use `referenceData.users()` for the list: "the users are read afresh...".
6. Drop `u.id === me` from `disabled`: "an administrator sees every user...".

### Exit criteria

- A test for every criterion, named by its number: yes.
- Committed before any build, draft pull request linked: yes.
- The pipeline shows the new tests failing: yes for AC3 and AC4; AC1's and AC2's browser tests as explained above.

### Side effect to know about

Running `tests/acceptance/*.test.mjs` locally after main has moved makes the "tests unchanged" checks run
`git fetch --depth=1`, which marked the shared clone (`risc-lab-svelte`, used by every worktree) as shallow and hid
main's history. I restored it with `git fetch --unshallow origin`. Fetch main before running those checks.

### Checkpoint

- Why: the context hook reported about 152k of 300k tokens and asked for a stop at this stage boundary.
- Learned: `ROLE_LABEL` must come from `lib/core/reference`, not `core/utils/workflow` (else `npm run check` fails).
- Next step: Build, tasks 2 to 5. The draft that passed is in `.prime/tmp/RISC-61/draft/`: `admin.ts` (to
  `src/lib/core/services/`), `user-management.ts`, `+layout.svelte` and `+page.svelte` (to `src/routes/(app)/admin/`).
  Review it against the design, commit it task by task, then the sensitivity check, `probe.ts` and `probe2.ts` on old
  and new (`.prime/tmp/RISC-61/sbs`), and the pipeline.
- Command: `npx --prefix <worktree> playwright test -c <scratch>/sbs/playwright.config.ts --project=<name>`.
- Open: nothing for a person. Not moved: Ready to build is full (2 of 2: RISC-55, RISC-58), so the card stays in Test design, finished. When a place frees, move it (prime-done, Test design to Ready to build) and go on to Build. Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The page, the admin area's header and tabs, the service and the helper are built as designed, with the plan's answer
(a failed save keeps showing the unsaved value). No acceptance test or existing test was changed. Main had not moved
since Test design. The source started from the draft Test design describes, reviewed against the old component.

One fault found by the side by side and fixed in `e3b2e5d`: the page had a space between a name and its "You" chip;
the old page has none. The acceptance tests had passed with it, so they do not look at that space.

### Compared

Old build of `cba2465` and new build of `e3b2e5d`'s source, Chromium, en-US, UTC
(`docs/cards/RISC-61-sbs/`: config, `probe.ts`, `probe2.ts`, `shot.ts`).

- The nine old-app checks (five Users & roles, smoke, phone, two redirects): pass on both. Run on `69f8841`'s build,
  before the space fix; the pipeline runs them again on the final commit.
- 19 printed values from eight probe tests: page text for an administrator and an officer, title, role options, active
  tab, failed role change, failed switch on and off, stored users, failed load and retry, loading, one and two saves
  in flight, a save after a failed one, focus. All equal (`build-values.txt`).
- Screenshots at 1440 x 900, administrator and officer: the PNG files are identical (same SHA-1).

`probe.ts` was changed once: it counted the skeleton before the new app had mounted (0 against 1); it now waits for the
matrix heading first, on both apps.

### Not compared

- Other browsers, locales and time zones; screenshots at phone width (only the no-horizontal-scroll check ran there).
- HTML markup, beyond text, roles and labels. Nothing was masked in what was compared.
- A session that ends during a save (shared request layer, RISC-11).
- `/admin/audit` and `/admin/system`: RISC-62.

### Known differences

- The "Audit trail" and "System & mock API" tabs open placeholders until RISC-62 (agreed at Plan).

### Sensitivity check

`prime-sensitivity`, each change alone in a scratch copy, baseline green, all six KILLED by the test Test design named.
Records: `docs/cards/RISC-61-sensitivity/`.

| Change | Test that failed |
|---|---|
| Rows keyed by id | the unsaved role stays while another row saves... |
| Rows rebuilt from stored values after a failed save | a failed role change... |
| Box not set back after Cancel | switching off asks first... |
| Row left locked after a failure | a failed role change... |
| Cached user list | the users are read afresh... |
| Own row's role select unlocked | an administrator sees every user... |

A first attempt was inconclusive: the copy had no `node_modules`, so its baseline was red. The recorded runs copy them in.

### Pipeline

- `69f8841`, the whole feature before the space fix: success,
  https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51067370944
- The final commit is the one that adds this section, so its run cannot be linked here: it is in the done comment on
  the card and under the pull request's checks. The pipeline runs every acceptance test; none runs outside it.

### Exit criteria

- Pipeline passes on the latest commit, acceptance tests unchanged: see the done comment.
- Pull request ready for review: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/29

## Verify, the verifier (Tess), 2026-12-22

**Sent back to Build.** Checked: main `2459cfa`, head `c36752d`. Pipeline on that head: [run 51069180775](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51069180775), green, no retries. Red run: [51064233502](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51064233502) on `611e1f3`, 19 failed (5 AC3, 14 AC4). I did not read this file, the comments or the commit bodies. The criteria are as the person's answer states them.

| Criterion | Test | Result on `c36752d` | Holds |
|---|---|---|---|
| AC1 old end-to-end tests | the five "Users & roles" specs, byte for byte the old file; AC1 file checks | pass | yes |
| AC2 smoke, phone, redirects | smoke `/admin`, phone `/admin`, two redirects; AC2 file checks | pass | yes |
| AC3 texts and permissions | AC3 spec (5), AC4 "what the page shows" (4) | pass | **not fully tested**: findings 1 and 2 |
| AC4 requests and failures | AC4 spec (14) | pass | yes, also by side-by-side |
| AC5 type check, size budgets | `npm run check`, `typecheck:e2e`, 4 kB style and 1.5 MB load tests | pass | yes |
| AC6 existing tests unchanged, pipeline green | AC6 file checks; 208 + 2 checks, 2487 unit, 279 e2e | pass | yes |

### For the builder

1. **No test notices a blank "Last sign-in" cell.** Replace `{relativeTime(u.lastLogin)}` in `admin/+page.svelte` with nothing: all of `src/acceptance/risc-61` passes. Only the column's heading is checked. The page itself is right today. Add an AC-numbered test of the text.
2. **No test notices a locked switch that does not look locked.** Remove `class:is-disabled={!isAdmin || u.id === me}`: all pass. Add a check for the admin's own row and for the officer's rows.
3. **`/admin?x=1`: "Users & roles" is highlighted; in the old app it is not** (Angular's exact match includes the query string; `/admin#y` is highlighted in both). Reached only by a hand-typed address. No answer accepts it: match the old app, or put it to the person as a difference. The Screening tabs on main differ the same way.

### Side by side

Old: risc-lab `cba2465`, built on Node 18 (main's `/admin` is only a placeholder). New: the head's production build. Same Chromium, 87 scenarios, 228 snapshots: element tree, texts, attributes, control states, position and size of every element, toasts, dialogs, focus, address, title, stored users and audit entries; 31 full-page screenshots.

Inputs: administrator and officer at five sizes and in dark theme; five locales and time zones (de, ar, hi, fa, Honolulu); four roles and signed-out at five addresses; every user to every role; every switch off, on, cancelled, Escape, backdrop; slow and failed loads with Try again; saves in flight, two rows at once, leaving mid-save; failed role and switch saves followed by saves on the same and another row; stored data that is hostile, long, blank, missing, odd-dated, reordered, single-user, 68 users; refused saves and an ended session.

After a failed save the unsaved role or switch position stays on show, as the person asked, in every order tried.

Result: 220 of 228 agree. The other eight:

| Difference | Snapshots | From this change |
|---|---|---|
| Tab highlighted with a query string | 2 | yes, finding 3 |
| After a tab click, focus is on the page body; old: on the link | 3 | no: every tab and menu link on main does it |
| Session ended while opening `/admin`: the sign-in address carries `/admin`; old: a nested sign-in address | 1 | no: main does it at `/alerts` too |
| Two stored users with one id, then a save: error page; old: carries on | 1 | yes, but only by hand-editing browser storage |
| Loading bar in one snapshot taken near its 120 ms start | 1 | no: timing; which app showed it swapped between runs |

Screenshots: 28 of 31 byte-identical; three differ in at most 4 pixels by 1 step of 255.

Main against head: every other page's built file keeps its content hash; only the admin page, its layout and the app entry change.

Not compared: page bodies of the dashboard, audit and system pages (placeholders, agreed). Masked: Angular and Svelte generated class and attribute names, component wrapper elements, repeated spaces, stored times below the hour, and the content of a focused `body`. The clock and random numbers were fixed. Attribute order was ignored.

### Sensitivity

15 mutants of my own with `prime-sensitivity`, each on a fresh copy. To write them I looked at the page's markup and single lines of the script, after the side-by-side runs. **13 killed:** page undone, own role unlocked, own switch unlocked, switch not locked while saving, officer may edit, Cancel leaves it off, no question, rows keyed by id, row left locked after a failure, saved row ignored, tab not exact, old error kept on retry, wrong role in the matrix. **2 survived:** findings 1 and 2.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-22, after Verify's send-back

All three findings are fixed, and the avatar gap the blind reviewer named has a test too. No existing or acceptance
test was changed; the new ones are in `src/acceptance/risc-61/AC4-visible-details.svelte.spec.ts` (10 tests).

| Finding | What was done | Fault planted | Result |
|---|---|---|---|
| 1. Blank "Last sign-in" unnoticed | AC3 test of the eight texts, "just now" to "2y ago" | cell blanked | killed |
| 2. Locked look unnoticed | AC4 tests: administrator (own row only, also while another row saves), officer (all rows) | class removed | killed |
| 3. "Users & roles" highlighted at `/admin?x=1` | matched to the old app in `admin/+layout.svelte` (`8602331`); AC4 tests at six addresses | the fix undone | killed |
| Reviewer: avatars unnoticed | AC3 test: each row's avatar, name and width | avatar removed | killed |

- Tests first: `e23ffa2`, pushed before the fix. Its run fails on exactly the two query-string tests, 2495 others pass:
  https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51095138149. The other eight new tests passed at
  once, because the page was already right there; the planted faults show they would notice a break
  (`docs/cards/RISC-61-sensitivity/7` to `10`, each alone on a fresh copy).
- `npm run check`: no errors.
- The final commit's pipeline run is in the done comment and under the pull request's checks.

### Compared again

`docs/cards/RISC-61-sbs/probe3.ts`, old build of `cba2465` and new build of `8602331`'s source, Chromium, en-US, UTC:
the highlighted tab at 11 typed addresses (query string, fragment, both, empty `?`, trailing slash, the other two tabs),
and each of eight rows' last sign-in text, locked class and opacity, for an administrator and an officer (16 rows).
All 27 equal, nothing masked. The probe failed twice before that on its own blank page between addresses, on both apps
alike; the fixture's console-error check is off in the recorded version. The earlier probes and screenshots were not
rerun: the only source change is the tab condition.

### Left as they are

- Two stored users with one id, then a save: the new page shows an error, the old one carries on (Verify's table). Only
  hand-edited browser storage gets there. Not fixed here, and no person has accepted it.
- The Screening tabs on main have the same query-string difference. Another card's code: raised on the card as a risk.
- Keyboard focus after a tab or menu click: the whole app, already raised by Verify.

## Verify, Tess, 2026-12-22 (second pass, head 4cfa3c4)

Verdict: every criterion holds. Checked: main `2459cfa`, head `4cfa3c4`, old app risc-lab `cba2465`. This section is the only change in the commit that adds it.

What I worked from: the card's description and the person's answers (the criteria as summarised in the answered question; I did not read this file), the pipeline, the tests, the old source, and my own runs. I did not read the change as a whole. I saw its test-configuration diff, the names of its changed files, and single lines of the page and tab layout used as edit points for the breaks below.

My scratch folder held an earlier Verify run's clones and scripts. I read and reused the scripts, rebuilt the head, made all outputs again, and left that run's verdict and section unopened. The old and main builds are the ones that run made; both checkouts are clean and on the commits above.

### Criteria

Pipeline on `4cfa3c4`: [run 51096460677](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51096460677), all steps green (208 acceptance checks, 2497 unit tests; end-to-end runs of 127, 102, 16, 19 and 15). Red before the build: [run 51064233502](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51064233502), 19 of this card's tests failing because the page was missing. Red before the query-string fix: [run 51095138149](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51095138149), 2 failing.

| Criterion | Tests | Result on 4cfa3c4 |
|---|---|---|
| AC1 the old page's end-to-end tests | `e2e/admin.spec.ts`, 5 "Users & roles" specs, byte for byte the old file; `RISC-61-AC1-*` | pass |
| AC2 smoke, phone, redirects | `/admin` smoke row, `/admin` phone row, the two redirect specs; `RISC-61-AC2-*` | pass |
| AC3 texts and permissions | `AC3-user-management-rules` (5), the two AC3 tests in `AC4-visible-details` | pass |
| AC4 requests and failure handling | `AC4-page-behaviour` (14), the eight AC4 tests in `AC4-visible-details` | pass |
| AC5 type check and size budgets | Check, Type check e2e, Build output, both first-load budget specs; `RISC-61-AC5-*` | pass |
| AC6 existing tests unchanged, pipeline green | `RISC-61-AC6-*`, the whole run | pass |

The person's answer on failed saves (keep today's behaviour) holds: after a failed role change or switch, the unsaved value stays shown in both apps, nothing is stored, and later saves on the same or another row leave the same state in both.

### Side by side, old build against head build

87 scenarios, 228 page and stored-data snapshots plus 87 lists of page errors, 31 full-page screenshots. Covered: administrator and officer at five sizes and in the dark theme; five other locales and time zones; four roles and signed out at five addresses; every role change and every switch for the seven other users; cancel, Escape and backdrop; slow and failed loads; saves in flight; failed saves; ten kinds of altered stored data; an account switched off or demoted meanwhile. Compared: address, title, element tree, classes, attributes, positions, control states, toasts, dialogs, focus, stored users and the six newest audit entries.

Not compared: framework-generated classes and attributes; `class`, `style`, `name`, `size`, `kind`, `rows`, `title` and `subtitle` as raw attributes (classes are compared as a sorted list, `title` is kept on ordinary elements); minutes and seconds of stored times. Clock and random numbers are fixed, and the country and currency services are answered from the fixtures. A one-letter change planted in a snapshot was found.

18 of 315 snapshots and lists differ in content:

- 12 are pages other cards own: the dashboard (where a refused role lands) and the audit and system placeholders the person agreed until RISC-62. Address, title and toasts are the same in all 12.
- 3 are keyboard focus after a click on a tab: the old app keeps it on the link, the new one puts it on the page body. Main already does this on the screening tabs and the sidebar, so this card did not cause it.
- 1 is the return address when the signed-in account was switched off meanwhile: the old one nests the sign-in address inside itself, the new one returns to `/admin`. Main already does this.
- 2 are one scenario: two stored users given the same id by hand. The old page carries on after a save; the new one shows "500 Internal Error" (`each_key_duplicate`). This card's page causes it. The app cannot create such data: the ids come from the fixed data set and no screen adds a user. No criterion covers it, so it goes into the accept question.

Screenshots: 28 of 31 byte-identical; the other three differ in at most 4 pixels by 1 of 255.

### Sensitivity

18 breaks of one fault each, every one on a fresh copy with a green baseline, run against `src/acceptance/risc-61`. All 18 were caught by the test named for them: page undone; own role unlocked; own switch unlocked; switch not locked while saving; officer may edit; Cancel leaves the switch off; no question asked; rows keyed by id; row left locked after a failure; saved row ignored; tab match not exact; tab match ignores the query string; locked look removed; last sign-in blank; avatar size; error not cleared on retry; "You" on every row; officer added to "Manage users".

A first round was inconclusive (the copies had no installed packages, so the baseline was red) and is not counted.

### Gaps

- Only Chromium was run, here and in the pipeline.
- The duplicate-id case above has no test.
