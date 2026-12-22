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
