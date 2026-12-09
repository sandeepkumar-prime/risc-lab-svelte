# RISC-19: Formatting functions and basic UI components

Slice 2 of the shared components work (split agreed in RISC-Q14 on RISC-14). Branch `card/RISC-19`, made from main at `6589134`.

## Assess, the card lead, 2026-12-09

The whole old `shared` folder was assessed on RISC-14 (its card file, section Assess, on branch `card/RISC-14`). This section adds only what is particular to this slice.

### What this slice ports

| Old code (risc-lab `cba2465`, `src/app/shared/`) | New home (proposed) |
|---|---|
| 6 pipes in `pipes/pipes.ts`: relative time, money, initials, file size, flag, is-past | plain functions in `src/lib/format.ts` |
| the 13 of `pipes/pipes.spec.ts`'s 18 tests that cover those 6 (the other 5 cover status label and country name, which go with slice 4) | `src/lib/format.spec.ts` (Vitest, Node project) |
| 11 components in `components/ui.components.ts`: page header, stat card, risk score, avatar, pagination, sort header, empty state, error state, skeleton, tabs, modal | `src/lib/components/*.svelte` |
| click-outside and autofocus in `directives/directives.ts` | Svelte actions in `src/lib/actions.ts` |
| the fade and slide-in animations in `animations.ts` | Svelte transitions in `src/lib/transitions.ts` |

Estimated new source: about 375 lines (components about 245, functions about 75, actions, transitions and exports about 55), under the 400-line limit.

### What it depends on

- **RISC-14 (in review): the `Icon` component and the global stylesheet.** 9 of the 11 components draw icons, and all of them are styled only by the global stylesheet's class names. Until RISC-14 is merged, this card's components cannot be built or tested on a branch made from main.
- Nothing else: none of the six functions or eleven components uses the core, auth or service code of RISC-8, RISC-11 or RISC-12.

### What changes in the port, and what must not

- Angular's router links (page header crumbs, stat card) become plain `<a href>`; the stat card's link list and query parameters become one URL.
- Outputs (`pageChange`, `sortChange`, `retry`, `close`, `activeChange`, `pageSizeChange`) become callback props.
- The sort header is an Angular component on a `<th>` (`th[appSort]`); in Svelte it becomes a component that draws the `<th>` itself, with the same `aria-sort` and button.
- Projected content (the page header's badge and actions, the modal's body and footer) becomes Svelte snippets.
- The pagination's `number` pipe becomes en-US number grouping.
- Must not change: the markup and class names (the global stylesheet styles by class), `aria-*` attributes and roles, every default value, the modal closing on Escape and on a backdrop click, and the fade timings (150 ms in, 120 ms out).
- The old e2e specs select only `.stat-card` and `aria-sort` among these components; no global stylesheet rule targets their element names (only `app-icon`'s, which RISC-14 keeps).

### Baseline (before the change)

Main is unchanged since RISC-14's Assess: pipeline [run 48256151258](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48256151258) on `6589134` green (acceptance 17 of 17, build output 1, unit 2 of 2, e2e 3 of 3). Commands: as in RISC-14's card file, plus Playwright's container image for browser tests on this machine (`docs/cards/RISC-14-in-playwright-image.sh` on `card/RISC-14`).

### Change readiness

Verdict: **proceed with review** (new files only; no codebase assessment of the new app, no built head to compare). Card: `.prime/tmp/RISC-19/readiness/changes/Port-six-formatting-functions-and-el-2026-12-09.md` in the programme folder.

### Side-by-side

- Functions: RISC-14's harness (`docs/cards/RISC-14-sbs/`) already recorded the old pipes' output; **241 of its 437 inputs** cover this card's six functions (relative time 61, money 139, initials 11, file size 14, flag 8, is-past 8). Build runs the new `src/lib/format.ts` against them; the target is **0 differences**, including the old oddities the harness already records (`money(-0)` gives `-$0`, `fileSize(-5)` gives `NaN undefined`, `initials("   ")` gives an empty string). The harness needs a small option to compare only the functions a module exports.
- Components: there is no running old app on this machine to render them side by side. Proposed for Plan: component tests that assert the old template's markup, classes, attributes, defaults and events, taken from `ui.components.ts` line by line.

### Is it one slice? (INVEST)

- Independent: **not until RISC-14 is merged** (the icon and stylesheet). The six functions alone could merge now.
- Negotiable: yes. Valuable: yes, every page card needs them. Estimable: yes. Small: about 375 lines, one pull request. Testable: yes.

### Decisions for Plan (each with my proposed default)

1. **Order against RISC-14**: keep this one card, and start its Test design only once RISC-14 is merged to main (default: RISC-14 is already in review, so the wait is short and nothing is built on unmerged code). Or split the six functions off as their own card, which could merge now.
2. **Criteria**: one numbered set, proposed at Plan (functions match the old pipes on all recorded inputs and the 13 ported tests; each component keeps the old markup, defaults and events; existing tests unchanged; pipeline green).
3. **Consequence**: contained (display code in a new app; no data, security, money or other teams' code).

### Decisions I took myself (SA-3)

- The components keep their old element names as wrappers (`<app-stat-card>` and so on), as RISC-14 did for `<app-icon>`: the old page layouts place these elements in grids and flex rows, and dropping them could shift layouts the later page cards must match. The skeleton's old host style (`display: grid; gap: 10px`) moves onto its wrapper.
