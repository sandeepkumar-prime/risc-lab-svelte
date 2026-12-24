# RISC-71: Transactions customer link reloads the app, and Back after a case search does nothing

Origin: risk RISC-67, option 1 chosen by sandeep.kumar in RISC-Q130 ("run both pages and fix what reproduces, with tests").

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

### In one paragraph

Both faults are real. In the old app neither happens. (1) On Transactions, the customer link in a row and every link in
the details window load the whole app again. (2) On Cases, one Enter in the search box writes the same address to the
history twice, so the first Back appears to do nothing. The same cause as (2) also shows on Alerts (as bad as Cases) and,
more mildly, on Transactions and Customers, where only a repeated search adds a useless Back step. RISC-58 fixed both
faults on the SAR list, so the pattern exists.

### Where the application sits

- Target: `risc-lab-svelte`, repository root, SvelteKit 3 / Svelte 5; branch `card/RISC-71` from main `abd9c3d`.
- Reference (read only): `risc-lab` `cba2465`, Angular 15.

### Baseline (before the change)

Pipeline on main `abd9c3d`, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51532100629
Acceptance checks 279, build output 2, unit 3,033 in 169 files, e2e 140 + 167 + 16 + 19 + 15 = 357.
**3,671 of 3,671 pass.** They pass with both faults present, so no existing test sees either.

### Commands

As `.prime/facts.md`, "Target build and test": `npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`;
`npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`.

### Side-by-side

`docs/cards/RISC-71-sbs/run.mjs` drives both production builds in Chromium, a fresh context per input; results in
`RISC-71-sbs/result.json`. New side: a build of `abd9c3d`. **56 inputs, 37 differ, none could not run.**
Compared: the address after the action, whether the page was loaded again, history entries added, whether a dialog is
open, and after one Back the address and the search box's text. Query strings are compared decoded. Not compared: screen
content, requests, scroll and focus.

| Group | Inputs that differ | Old | New |
|---|---|---|---|
| A. Transactions, customer link in a row (click or Enter; plain, filtered, sorted page 2) | 10 of 10 | moves within the app | loads the app again |
| B. Transactions, links in the details window (customer, Related alerts, Screen counterparty, All activity for customer) | 4 of 4 | moves within the app | loads the app again |
| C. Cases, Enter in the search box (table, board, two status filters; text, empty, twice) | 12 of 12 | at most 1 entry; Back leaves the search | 2 entries per Enter; the first Back stays put |
| D. Cases, Table or Board pressed while already on that view | 2 of 2 | 0 entries | 1 entry |
| E. Alerts, Enter in the search box | 3 of 3 | as C | as C |
| F. Transactions, empty or repeated search | 4 of 6 | 0 entries for the repeat | 1 entry for the repeat |
| G. Customers, empty or repeated search | 2 of 3 | as F | as F |

Same in both: a first search with text on Transactions and Customers; the row click and Enter that open the details; the
banner's customer link; the links on Cases; the Board button from the table; a status change; and all 9 inputs on SAR,
Screening history and Admin audit, which already ignore an address they are at.

An earlier run of this stage was stopped before it recorded anything. It left the script and a result taken on `aab0b83`;
this section uses a new run. One input was corrected: "Related alerts" was looked for on an unflagged transaction, which
has no such link in either app.

### Causes

- A: `transactions/+page.svelte`, the row's customer link calls `stopPropagation`. SvelteKit's router listens for clicks
  above the page, so a stopped click falls through to the browser, which loads the address afresh.
- B: `lib/components/Modal.svelte`, the dialog calls `stopPropagation` on every click, so that a click inside does not
  count as one on the backdrop. Same effect on every link in any modal. Read from the code; the build's tests will prove it.
- C to G: Enter fires both the box's `search` event and the form's submit. The old Router ignored a navigation to the
  address it was at. `navigate` on Cases, Alerts, Transactions and Customers does not.

### Change map

- Lands in: `src/routes/(app)/transactions/+page.svelte` (row link, row handlers, `navigate`),
  `src/lib/components/Modal.svelte` (the dialog's click handler), `src/routes/(app)/cases/+page.svelte` (`navigate`).
  If the person agrees: `alerts/+page.svelte` and `customers/+page.svelte` (`navigate`).
- Pattern to follow: `src/routes/(app)/sar/+page.svelte`, `navigate` and `open` (RISC-58, `c35826a`).
- Users of `Modal`: customer profile, alerts list, alert investigation, transactions, screening history.
- Existing tests beside it, to stay unchanged (SA-2): `lib/components/Modal.svelte.spec.ts` (a click inside does not
  close), `acceptance/risc-54/AC3-panel-and-modal.svelte.spec.ts` (the customer link does not open the details; each
  link closes the window), `routes/(app)/cases/page.svelte.spec.ts`, `e2e/transactions.spec.ts`, `e2e/cases.spec.ts`.
- What runs it: a static build on any static host (`vite preview` in the pipeline); no job or scheduler. Each action
  reads from the in-browser mock API and writes only the browser's history. A failed read shows the page's error state.
- Open work on the same files: RISC-69 (pull request 32, in Review) edits comments beside `navigate` in transactions,
  alerts and customers. Expect a small text conflict for whichever merges second. RISC-70 (pull request 33) does not
  touch the files above.

### Size (`prime:slicing`)

One card: "moving around these pages works as in the old app" is one thing a person can try, in one sitting. A few lines
in three to five source files, plus tests. No other repository.

### Decisions a person will need (asked in Plan)

1. The numbered criteria.
2. Whether Alerts and Customers are fixed here too. The risk names only Transactions and Cases.
3. The consequence mark.

### Exit criteria

- Branch exists and is linked from the card: yes.
- Folder and test command: above. Tests before the change: 3,671 pass.
- One slice a person can try: yes, above.
