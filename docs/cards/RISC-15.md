# RISC-15: Layout and app shell with routing

Slice of RISC-1. Branch `card/RISC-15`, made from main at `40e15b8` (RISC-6, 7, 8, 11, 12, 14, 19 and 23 merged).

## Assess, the card lead, 2026-12-11

### In one paragraph

The card ports the old app's shell (sidebar with role-filtered navigation, collapse, mobile menu, top bar with global search, notifications, theme toggle and account menu, progress bar) and its routing (root redirect, role guards on SAR, rules and admin, page titles, not-found). The app component's job (toast and confirm mounted once) is already done by RISC-12 in `src/routes/+layout.svelte`. About 300 reference lines; the port should be about 350 lines, inside the size limit. **One slice**, which a person can try by signing in. It is **not independent**: search, notifications and the progress bar need RISC-24 (in Build), so Build should start after RISC-24 merges. The side-by-side shows one group of differences: every signed-in reference spec stops at the missing shell.

### Where the application sits

- New app: repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node >= 22.17, adapter-static, single-page app, `ssr = false`).
- Old app (read only): `risc-lab` at `cba2465`.

| Old file | What it holds | Lines | Status in the new app |
|---|---|---|---|
| `app.component.ts` | router outlet, toast container, confirm dialog | 11 | done (RISC-12, `src/routes/+layout.svelte`) |
| `app-routing.module.ts` | `/login`; shell with AuthGuard; `''` -> `dashboard`; 9 lazy feature routes with titles; RoleGuard on `sar` (investigator, compliance_officer, admin), `rules` and `admin` (compliance_officer, admin); `**` -> not found; `scrollPositionRestoration: 'top'` | 56 | sign-in guard, `/login`, not-found done (RISC-11). **This card**: root redirect, role guards wired to routes, titles, routes for the 8 features without pages |
| `layout/nav.ts` | 9 nav items in 3 sections, roles per item | 21 | **this card** |
| `layout/shell.component.ts` + `.html` | sidebar, collapse (`riskguard.sidebar`), theme (`riskguard.theme`, `data-theme`), mobile menu and scrim, search (250 ms debounce, 2+ characters, groups customers, alerts, cases, "Searching…", "No matches for “…”"), notifications (unread count, mark all read, open target), account menu (name, email, team, "My open alerts", "My active cases", sign out), menus close on navigation and click outside, progress bar | 221 | **this card**, on RISC-24's `dashboard` service and loading indicator |

No unit spec for the shell or routing in the reference. Its proof is the black-box e2e specs below.

### Baseline (before the change)

On `40e15b8`, in Playwright's image `mcr.microsoft.com/playwright:v1.65.2-noble` (this machine lacks Chromium's libraries, and its `npm` is the Windows one), script `docs/cards/RISC-15-sbs/baseline.sh`, logs in `.prime/tmp/RISC-15/baseline/` of the programme folder:

- `npm ci`, `npm run check` (0 errors, 0 warnings), `npm run typecheck:e2e`, `npm run build`: pass.
- Acceptance checks (`node --test tests/acceptance/*.test.mjs`): **42 of 42**.
- Build output (`node --test tests/build/*.test.mjs`): **2 of 2**.
- Unit (`npm run test:unit`): **934 of 934** in 51 files.
- E2E (`npm run test:e2e`): **33 of 33** (desktop and mobile).
- Pipeline on main at `40e15b8`: [run 48716397277](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48716397277), green.

### Commands (the new app's own)

`npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:unit`, `npm run test:e2e` (port 4317 or `BASE_URL`), `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`. In the container: mount the worktree at `/w` and the main repository's `.git` at its own path.

### Change map

- Lands in: `src/routes/(app)/+layout.svelte` (the shell, now a bare frame), a new `src/lib/layout/nav.ts` (or beside the shell), `src/routes/+page.svelte` or a `+page.ts` (root redirect), `src/routes/(app)/{alerts,cases,customers,transactions,screening,sar,rules,admin}/` (placeholder pages with the reference's titles until each feature card), `+layout.ts` in `sar`, `rules`, `admin` calling RISC-11's `requireRole` (`src/lib/core/guards/guards.ts`).
- Uses: `auth` (`src/lib/core/services/auth.svelte.ts`: `user`, `hasRole`, `logout`), `Icon`, `Avatar`, `clickOutside`, `relativeTime`, `ROLE_LABEL` and the case status label (`src/lib/core/utils/workflow.ts`), RISC-24's `search`, `notifications`, `markAllRead` and `createLoadingIndicator()`.
- Entry points: every signed-in address; `/` for the redirect.
- What runs it: the browser. `npm run build` makes a static site; `vite preview` or Playwright's web server serves it, and the static fallback `index.html` answers every route. On success the shell renders and writes only `localStorage` (`riskguard.sidebar`, `riskguard.theme`) and the `data-theme` attribute. On failure: a failed search or notification read shows nothing (reference catches it); a failed "Mark all read" toasts through RISC-11's request layer; a role refusal redirects to `/dashboard` with the "Access restricted" toast (RISC-11's `requireRole`). Nothing is written to disk.

### Change readiness

Verdict: **proceed with review**. Planned change, five files named; no codebase assessment, no built head and no canary to measure. Card: `.prime/tmp/RISC-15/readiness/changes/RISC-15-port-the-reference-s-shell-n-2026-12-11.md` in the programme folder.

### The old app's gates

Recorded in `.prime/facts.md` ("Reference gates") this run: Karma/Jasmine `src/**/*.spec.ts`, Playwright `e2e/**/*.spec.ts`, TypeScript strict with extra flags and Angular strict templates, no lint, no coverage threshold, bundle budgets. Nothing new for this card.

### Side-by-side

Inputs: the reference's own specs that touch the shell, byte-identical from `cba2465`: `shell-navigation.spec.ts` (20, desktop), `mobile.spec.ts` (20, mobile; copied as `ref-mobile.spec.ts` because the new app's `e2e/mobile.spec.ts` is RISC-7's own test), and `auth.spec.ts` (14, desktop; nothing deferred). 54 tests.

- Old: all 54 pass (RISC-6's recorded run at `cba2465`, `docs/cards/RISC-6-e2e-baseline.txt`).
- New, at `40e15b8`: **6 pass, 48 fail** (`docs/cards/RISC-15-sbs/summary.txt`; script `run-new.sh`; config change `playwright-config.diff`; log `.prime/tmp/RISC-15/sbs/out/` in the programme folder).
- One group of differences: **no shell**. All 48 stop at the sign-in fixture's wait for the "Account menu" button (`e2e/support/fixtures.ts` line 52), example `shell-navigation.spec.ts:14 analyst sees exactly the permitted sidebar links`. Nothing masked; pass or fail per test compared.

What the shell alone can make pass (with RISC-24 merged and placeholder routes): 23 of the 48.
- shell-navigation, 18: four role link sets, five role redirects, active link, not-found, root redirect, search by ID, search with no matches, notifications, theme, account menu, collapse.
- mobile, 2: sign-in page fits, sidebar behind the menu button.
- auth, 3: expired session, signing out, signed-in user visiting `/login`.

Need feature pages, stay deferred by title naming their card, 25: "every sidebar link opens its page" (all features, dashboard greeting), "global search finds customers…" (customer page, RISC-13), 17 mobile "no horizontal page scroll" (each page's heading), "alert triage on a phone" (RISC-16), auth "signs in … lands on the dashboard", "persona button" (dashboard), "returns to the originally requested page", "a token the API rejects" (alerts, RISC-16), "session survives a reload" (cases).

### INVEST

- Independent: no. Search, notifications and the progress bar need RISC-24 (Build). A person split RISC-24 out of this card (comment 2026-12-10 10:28), which I take as the slicing agreed. RISC-19 and RISC-11, named as blockers on 2026-12-10, are merged.
- Negotiable: yes; placeholders and the handling of the scaffold's home-page tests are open (below).
- Valuable: yes; every page card needs the shell, and 23 reference specs and 6 of RISC-11's deferred specs turn on.
- Estimable: yes; about one working day.
- Small: about 350 lines of source; one pull request; roadmap of four steps (nav and shell, routing and guards, placeholders, specs undeferred).
- Testable: yes, by the 23 reference specs plus unit tests for the nav filter and the shell's state.

### Decisions for Plan (each with my default)

1. **The scaffold's home-page tests.** RISC-7's `e2e/home.spec.ts` ("AC5 home page loads with the title and heading RiskGuard"), `e2e/mobile.spec.ts` (AC5, checks the `RiskGuard` heading at `/`) and `src/routes/page.svelte.spec.ts` (AC4) pin a placeholder home page; the reference sends `/` to `/dashboard` (or `/login` when signed out). Standing answer SA-2 keeps existing tests unchanged, so this needs the person. Default: retire the three heading checks (the reference's "root URL redirects to the dashboard" replaces them) and keep the environment checks, pointed at `/login`; move RISC-7's mobile check to `e2e/scaffold-mobile.spec.ts` so the reference's `mobile.spec.ts` can come in byte-identical. RISC-14's `styles.spec.ts` keeps passing on `/login` unchanged.
2. **Feature routes with no page yet** (alerts, cases, customers, transactions, screening, SAR, rules, admin; only customers RISC-13 and alerts RISC-16 have cards). Default: placeholder pages with the reference's document titles and a one-line note, no copied heading, each replaced by its feature card; specs that need page content stay deferred by title with the card named.
3. **Proof**: the 23 reference specs above, byte-identical, undeferred on this card, plus unit tests. Default yes.

Questions are asked once, at Plan.
