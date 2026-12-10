# RISC-23 Modal: ignore Escape while a modifier key is held, as the old app does

Follow-up to RISC-19 (AC4, the modal's Escape). Branch `card/RISC-23`, from `main` at `d7796f0`.

## Assess, the card lead, 2026-12-10

### What differs
- Old: `app-modal` (risc-lab `cba2465`, `src/app/shared/components/ui.components.ts:383`) listens with `@HostListener('document:keydown.escape')`. Angular 15.2.10's key plugin (`@angular/platform-browser`, `KeyEventsPlugin.matchEventFullKeyCode`) builds the pressed key's full name with every held modifier among alt, control, meta and shift (`shift.escape`, `control.escape`...), so a listener for plain `escape` does **not** fire when any modifier is held. It also maps the key value `Esc` (and `\x1B`) to `Escape` and compares case-insensitively.
- New: `src/lib/components/Modal.svelte` closes on `event.key === 'Escape'` whatever modifiers are held, and does not close on `Esc`.
- So Shift+Escape, Ctrl+Escape, Alt+Escape and Meta+Escape close the new modal but not the old one.

### Change map
- `src/lib/components/Modal.svelte`: the `onkeydown` handler (one function).
- `src/lib/components/Modal.svelte.spec.ts`: RISC-19's tests stay unchanged (SA-2); new tests go in a new spec file beside it.
- No other component listens for Escape (`grep` over `src`); the confirm dialog of RISC-12 does not use its own key handler.
- Tests: `npm run test:unit` (Vitest, browser mode), `npm run check`, `npm run build`, `npm run test:e2e`; the pipeline `ci` runs them all. Facts: `.prime/facts.md` of the programme.

### Baseline (before the change)
Pipeline on `main` `d7796f0`: run [48523866872](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48523866872) green: 45 unit test files, 879 tests passed; 15 e2e passed.

### Slice
One slice: a few lines in one component and one new test file, provable alone, leaves `main` working. No split.

### Decisions a person will need (asked in Plan)
- The criteria (proposed below in the Plan question).
- Whether `Esc` (the old key value some browsers sent) also counts as Escape, as in the old app. Default: yes, it costs one comparison and matches the old app exactly.
- Consequence: contained (one UI component, no data, security or money).
