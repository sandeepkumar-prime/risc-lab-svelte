import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The reference's page specs (risc-lab cba2465, copied byte-identical into e2e/), run test by test as each
// page is built. playwright.config.ts keeps its deferred list as the shell card left it (RISC-15's acceptance
// test pins that list), and leaves these spec files out; this second run takes only the titles below.
// A card that builds a page adds its titles here. `npm run test:e2e` runs both configs (RISC-29, Test design).
export const pageSpecs: RegExp[] = [
	// RISC-29, customer list (e2e/customers.spec.ts; "Customer 360" waits for RISC-30)
	/Customer list lists all 140 customers, riskiest first$/,
	/Customer list risk chips combine and are announced as toggles$/,
	/Customer list flag chips filter PEP, sanctions, adverse media and review due$/,
	/Customer list KYC, type and segment selects filter the book$/,
	/Customer list search matches names$/,
	/Customer list impossible filter combinations show an empty state$/,
	// RISC-29, the /customers rows of the phone and resilience specs
	/Mobile layout \/customers has no horizontal page scroll$/,
	/Smoke: every route renders without errors \/customers$/,
	/Fault tolerance stored data from an older seed version is replaced$/
];

// RISC-16, alert queue (slice 1): e2e/alerts.spec.ts's "Alert queue" tests but the one that opens the detail
// page, auth's rejected-token test (it lands on /alerts) and the /alerts phone check. "Alert investigation", the
// detail-page phone checks and auth's return-to-page test wait for slice 2. These sit in their own list because
// RISC-29's AC2 test reads `pageSpecs` as RISC-29's rows only (docs/cards/RISC-16.md, Test design).
export const alertQueueSpecs: RegExp[] = [
	/Alert queue defaults to open alerts, 20 per page, newest first$/,
	/Alert queue filters by priority and reflects the filter in the URL$/,
	/Alert queue filters by scenario$/,
	/Alert queue filters by assignee: me and unassigned$/,
	/Alert queue status "All statuses" includes closed and escalated alerts$/,
	/Alert queue free-text search narrows results and can be cleared$/,
	/Alert queue shows an empty state when nothing matches$/,
	/Alert queue sorting by a column header updates order and URL$/,
	/Alert queue paginates forwards and backwards and changes page size$/,
	/Alert queue filters survive a reload because they live in the URL$/,
	/Alert queue bulk-assigns selected alerts to an analyst$/,
	/Alert queue select-all selects only open alerts on the current page$/,
	/Authentication a token the API rejects ends the session and explains why$/,
	/Mobile layout \/alerts has no horizontal page scroll$/
];

// RISC-47, case detail page, read (slice A): e2e/cases.spec.ts's five read specs, the /cases/CS-02051 phone and
// smoke rows and the detail-retry test. They run in the two case-detail projects below, each with this list as its
// own grep, because RISC-16's AC1 test pins the run's top-level grep to the two lists above and RISC-36's pins the
// test:e2e script (docs/cards/RISC-47.md, Test design). The case list, "Opening a case" and the actions (RISC-48)
// are not run here.
export const caseDetailReadSpecs: RegExp[] = [
	/Case investigation workflow shows the case header, stepper, tabs and subject$/,
	/Case investigation workflow QA decisions are locked for investigators \(four-eyes\)$/,
	/Case investigation workflow a case with a SAR links to the filing$/,
	/Case investigation workflow analysts see the SAR ID but cannot open it$/,
	/Case investigation workflow an unknown case shows an error state$/,
	/Mobile layout \/cases\/CS-02051 has no horizontal page scroll$/,
	/Smoke: every route renders without errors \/cases\/CS-02051$/,
	/Fault tolerance a failed detail request can be retried once the backend recovers$/
];

// RISC-51, case list page: e2e/cases.spec.ts's five "Case list" specs, auth's session-survives-reload test (it lands
// on /cases), the /cases smoke row and the /cases phone row. They run in the two case-list projects below, each with
// this list as its own grep, as RISC-47's do. "Opening a case" (/cases/new) waits for RISC-52.
export const caseListSpecs: RegExp[] = [
	/Case list defaults to active cases in a table$/,
	/Case list status filter covers every workflow state$/,
	/Case list search by case ID finds a single case$/,
	/Case list board view groups cases into workflow columns$/,
	/Case list analysts cannot open new cases from the list$/,
	/Authentication the session survives a full page reload$/,
	/Smoke: every route renders without errors \/cases$/,
	/Mobile layout \/cases has no horizontal page scroll$/
];

// RISC-48, case detail actions (slice B): e2e/cases.spec.ts's nine action specs and resilience's dialog-focus
// spec. They run in a project of their own because RISC-47's AC1 test pins the case-detail projects' grep to
// `caseDetailReadSpecs` alone (docs/cards/RISC-48.md, Plan).
export const caseDetailActionSpecs: RegExp[] = [
	/Case investigation workflow investigator submits for QA review; officer escalates; status and timeline update$/,
	/Case investigation workflow closing requires a comment$/,
	/Case investigation workflow cancelling a transition changes nothing$/,
	/Case investigation workflow officer returns a case to the investigator with a mandatory comment$/,
	/Case investigation workflow notes are added to the case$/,
	/Case investigation workflow evidence can be uploaded and removed$/,
	/Case investigation workflow rejects evidence over 10 MB$/,
	/Case investigation workflow reassigns the investigator and changes priority$/,
	/Case investigation workflow drafting a SAR from a case opens the new draft$/,
	/Keyboard and accessibility basics confirmation dialogs focus their comment box$/
];

// RISC-55, dashboard page: e2e/dashboard.spec.ts's eleven "Dashboard" specs, auth's two tests that land on the
// dashboard, the /dashboard smoke row and the /dashboard phone row. They run in the two dashboard projects below,
// each with this list as its own grep, as RISC-47's and RISC-51's do, so no earlier card's pinned list changes.
export const dashboardSpecs: RegExp[] = [
	/Dashboard greets the signed-in user by first name$/,
	/Dashboard shows the headline KPIs from the seeded dataset$/,
	/Dashboard renders every analytics panel$/,
	/Dashboard customer risk distribution matches the seed$/,
	/Dashboard case pipeline counts each workflow stage$/,
	/Dashboard the open-alerts KPI drills into the filtered alert queue$/,
	/Dashboard the high-risk KPI drills into customers filtered to high and critical$/,
	/Dashboard "My queue" opens my open alerts$/,
	/Dashboard SLA panel links to the alert queue sorted by due date$/,
	/Dashboard refresh reloads without losing data$/,
	/Dashboard analysts see rule codes as plain text, officers as links to the rule editor$/,
	/Authentication signs in with e-mail and password and lands on the dashboard$/,
	/Authentication a persona button signs in with one click$/,
	/Smoke: every route renders without errors \/dashboard$/,
	/Mobile layout \/dashboard has no horizontal page scroll$/
];

// RISC-52, open a new case: e2e/cases.spec.ts's three "Opening a case" specs, the /cases/new smoke row and the
// profile's "Open case" spec (RISC-30's profile run keeps leaving it out; RISC-Q105 item 2). They run in a project of
// their own, with this list as its grep, as RISC-47's, -48's and -51's do. The reference has no /cases/new phone row.
export const caseCreateSpecs: RegExp[] = [
	/Opening a case validates required fields before creating$/,
	/Opening a case creates a case for a customer with linked open alerts$/,
	/Opening a case warns before discarding a half-filled form$/,
	/Smoke: every route renders without errors \/cases\/new$/,
	/Customer 360 investigators can open a case directly from the profile$/
];

// RISC-53, transactions explorer list (slice A): e2e/transactions.spec.ts's nine list specs and the /transactions
// smoke and phone rows, in two projects of their own (each with this list as its grep), because the lists above
// are pinned by earlier cards' acceptance tests. "advanced filters…", "clicking a row opens…" and the keyboard
// spec's "table rows open with Enter…" wait for RISC-54; "details link to screening…" for a Screening page.
export const transactionListSpecs: RegExp[] = [
	/Transaction explorer shows totals for the full ledger and 25 rows per page$/,
	/Transaction explorer channel chips filter and combine$/,
	/Transaction explorer direction and monitoring-flag selects filter the ledger$/,
	/Transaction explorer the flagged KPI card toggles a flagged-only view$/,
	/Transaction explorer quick date ranges narrow the period$/,
	/Transaction explorer sorting by amount puts the largest transaction first$/,
	/Transaction explorer customer deep link scopes the ledger and can be cleared$/,
	/Transaction explorer searching for nonsense shows an empty state with a reset$/,
	/Transaction explorer exports the current view as CSV$/,
	/Smoke: every route renders without errors \/transactions$/,
	/Mobile layout \/transactions has no horizontal page scroll$/
];

// RISC-56, screening search: e2e/screening.spec.ts's fourteen "Name screening" specs, the /screening smoke and
// phone rows, and Customer 360's "header shortcuts…" (its Screen link lands here), in two projects of their own
// (each with this list as its grep), because the lists above are pinned by earlier cards' acceptance tests.
// "Screening history" and "Watchlists" wait for RISC-57; "details link to screening…" for RISC-54.
export const screeningSearchSpecs: RegExp[] = [
	/Name screening starts with an explanatory empty state and section tabs$/,
	/Name screening requires at least two characters$/,
	/Name screening an exact listed name is a strong match ranked first$/,
	/Name screening word order does not matter$/,
	/Name screening expanding a hit shows the list record$/,
	/Name screening an unlisted name is cleared automatically$/,
	/Name screening restricting to OFAC excludes PEP matches$/,
	/Name screening deselecting every list is flagged$/,
	/Name screening confirming a true match requires a rationale and records the decision$/,
	/Name screening escalating does not require a rationale$/,
	/Name screening example chips run a screening$/,
	/Name screening deep link with \?name= screens immediately$/,
	/Name screening reset clears the form and results$/,
	/Name screening country list comes from the public countries API$/,
	/Smoke: every route renders without errors \/screening$/,
	/Mobile layout \/screening has no horizontal page scroll$/,
	/Customer 360 header shortcuts open screening and transactions for this customer$/
];

// RISC-54, transactions explorer more filters and details (slice B): e2e/transactions.spec.ts's "advanced filters…"
// and "clicking a row opens…", and resilience's "table rows open with Enter…", in a project of their own because
// RISC-53's AC1 test requires `transactionListSpecs` to select none of them (docs/cards/RISC-54.md, Plan).
// "details link to screening…" waits for a Screening page; RISC-54's own AC2 spec runs its steps up to the URL.
export const transactionDetailSpecs: RegExp[] = [
	/Transaction explorer advanced filters: amount range and counterparty country$/,
	/Transaction explorer clicking a row opens the transaction details$/,
	/Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape$/
];

// RISC-58, SAR filings list: e2e/sar.spec.ts's four "SAR register" specs and the /sar smoke and phone rows, in two
// projects of their own (each with this list as its grep), because the lists above are pinned by earlier cards'
// acceptance tests. "SAR drafting", "SAR four-eyes review and filing" and the /sar/SAR-00501 rows wait for RISC-59.
export const sarListSpecs: RegExp[] = [
	/SAR register status strip counts every SAR by workflow state$/,
	/SAR register clicking a status filters; clicking again clears$/,
	/SAR register filters by jurisdiction and search$/,
	/SAR register links to cases awaiting a SAR decision$/,
	/Smoke: every route renders without errors \/sar$/,
	/Mobile layout \/sar has no horizontal page scroll$/
];

// RISC-59, SAR filing editor: e2e/sar.spec.ts's six "SAR drafting" and five "SAR four-eyes review and filing" specs
// and the /sar/SAR-00501 smoke and phone rows, in two projects of their own (each with this list as its grep), because
// the lists above are pinned by earlier cards' acceptance tests (docs/cards/RISC-59.md, Plan).
export const sarEditorSpecs: RegExp[] = [
	/SAR drafting a draft shows the editor, stepper, checklist and narrative counter$/,
	/SAR drafting submitting an incomplete SAR is refused with guidance$/,
	/SAR drafting validates the activity date range and narrative length$/,
	/SAR drafting saves a draft and keeps it after reload$/,
	/SAR drafting subjects can be added and removed$/,
	/SAR drafting leaving with unsaved edits asks for confirmation$/,
	/SAR four-eyes review and filing full lifecycle: investigator submits, officer approves and files$/,
	/SAR four-eyes review and filing an officer cannot approve a SAR they prepared$/,
	/SAR four-eyes review and filing returning a SAR requires a reason and re-opens it for the preparer$/,
	/SAR four-eyes review and filing an approved SAR can be filed straight away and links to its case$/,
	/SAR four-eyes review and filing an unknown SAR shows an error state$/,
	/Smoke: every route renders without errors \/sar\/SAR-00501$/,
	/Mobile layout \/sar\/SAR-00501 has no horizontal page scroll$/
];

// RISC-60, detection rules: e2e/rules.spec.ts's eleven specs (three "Detection rule library", eight "Rule editor") and
// the /rules and /rules/R001 smoke and phone rows, in two projects of their own (each with this list as its grep),
// because the lists above are pinned by earlier cards' acceptance tests. Each row is anchored with $, so /rules does
// not select /rules/R001 (docs/cards/RISC-60.md, Plan).
export const ruleSpecs: RegExp[] = [
	/Detection rule library lists all ten rules with summary KPIs$/,
	/Detection rule library enabling a rule versions it$/,
	/Detection rule library disabling a rule needs explicit confirmation; cancelling keeps it on$/,
	/Rule editor shows thresholds, definition and an empty backtest$/,
	/Rule editor out-of-range thresholds are rejected and block publishing$/,
	/Rule editor backtesting compares current and proposed thresholds without changing the rule$/,
	/Rule editor publishing creates a new version$/,
	/Rule editor discard reverts unsaved threshold changes$/,
	/Rule editor navigating away with unsaved changes asks first$/,
	/Rule editor "View alerts" opens the queue filtered by rule code$/,
	/Rule editor multi-parameter rules render every threshold$/,
	/Smoke: every route renders without errors \/rules$/,
	/Smoke: every route renders without errors \/rules\/R001$/,
	/Mobile layout \/rules has no horizontal page scroll$/,
	/Mobile layout \/rules\/R001 has no horizontal page scroll$/
];

// RISC-61, user management: e2e/admin.spec.ts's five "Users & roles" specs and the /admin smoke and phone rows, in two
// projects of their own (each with this list as its grep), because the lists above are pinned by earlier cards'
// acceptance tests. "Audit trail", "System & mock API" and the /admin/audit and /admin/system rows wait for RISC-62.
export const userManagementSpecs: RegExp[] = [
	/Users & roles admins see every user with editable roles, except their own$/,
	/Users & roles compliance officers get a read-only view$/,
	/Users & roles promoting a user changes what they can access$/,
	/Users & roles deactivating a user needs confirmation and blocks their sign-in$/,
	/Users & roles reactivating a user restores access$/,
	/Smoke: every route renders without errors \/admin$/,
	/Mobile layout \/admin has no horizontal page scroll$/
];

// RISC-57, screening history and watchlists: e2e/screening.spec.ts's four "Screening history" and three "Watchlists"
// specs, their two smoke rows, and transactions' "details link to screening the counterparty", in a project of
// their own because earlier cards' acceptance tests pin the lists above. The old app has no phone row for them.
export const screeningListSpecs: RegExp[] = [
	/Screening history lists seeded runs and filters by decision$/,
	/Screening history a new screening appears at the top of history$/,
	/Screening history opening a pending run lets you record a decision$/,
	/Screening history search finds runs by screened name$/,
	/Watchlists browses all 180 list entries and filters by source$/,
	/Watchlists filters by party type and searches aliases$/,
	/Watchlists "Test" screens a listed name$/,
	/Smoke: every route renders without errors \/screening\/history$/,
	/Smoke: every route renders without errors \/screening\/watchlists$/,
	/Transaction explorer details link to screening the counterparty$/
];

// RISC-62, audit trail and system settings: e2e/admin.spec.ts's four "Audit trail", six "System & mock API" and one
// "…when public APIs are unreachable" specs, resilience's outage spec (it ends on /admin/system), and the /admin/audit
// and /admin/system smoke and phone rows, in two projects of their own (each with this list as its grep), because
// RISC-61's AC1 test requires `userManagementSpecs` to select none of the eleven.
export const auditSystemSpecs: RegExp[] = [
	/Audit trail records sign-ins and business actions, newest first$/,
	/Audit trail filters by user, record type and free text$/,
	/Audit trail exports the current page as CSV$/,
	/Audit trail audit records link back to the affected entity$/,
	/System & mock API shows dataset counts from the deterministic seed$/,
	/System & mock API public data sources report live data when the APIs respond$/,
	/System & mock API presets fill the latency and failure fields$/,
	/System & mock API rejects max latency below min latency$/,
	/System & mock API applied settings are saved for the next session$/,
	/System & mock API reset discards all changes and reseeds$/,
	/System & mock API when public APIs are unreachable falls back to bundled countries and FX rates$/,
	/Fault tolerance API outages show a recoverable error state, and the admin can restore service$/,
	/Smoke: every route renders without errors \/admin\/audit$/,
	/Smoke: every route renders without errors \/admin\/system$/,
	/Mobile layout \/admin\/audit has no horizontal page scroll$/,
	/Mobile layout \/admin\/system has no horizontal page scroll$/
];

const project = (name: string) => {
	const found = base.projects?.find((p) => p.name === name);
	if (!found) throw new Error(`playwright.config.ts has no ${name} project`);
	return found;
};

export default defineConfig({
	...base,
	grep: [...pageSpecs, ...alertQueueSpecs],
	grepInvert: undefined,
	outputDir: 'test-results/pages',
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/pages' }]] : 'list',
	projects: [
		{ name: 'desktop', testMatch: ['**/customers.spec.ts', '**/resilience.spec.ts', '**/alerts.spec.ts', '**/auth.spec.ts'], use: project('desktop').use },
		{ name: 'mobile', testMatch: ['**/ref-mobile.spec.ts'], use: project('mobile').use },
		{ name: 'case-detail-desktop', testMatch: ['**/cases.spec.ts', '**/resilience.spec.ts'], grep: caseDetailReadSpecs, use: project('desktop').use },
		{ name: 'case-detail-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: caseDetailReadSpecs, use: project('mobile').use },
		{ name: 'case-actions-desktop', testMatch: ['**/cases.spec.ts', '**/resilience.spec.ts'], grep: caseDetailActionSpecs, use: project('desktop').use },
		{ name: 'case-list-desktop', testMatch: ['**/cases.spec.ts', '**/auth.spec.ts', '**/resilience.spec.ts'], grep: caseListSpecs, use: project('desktop').use },
		{ name: 'case-list-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: caseListSpecs, use: project('mobile').use },
		{ name: 'case-create-desktop', testMatch: ['**/cases.spec.ts', '**/resilience.spec.ts', '**/customers.spec.ts'], grep: caseCreateSpecs, use: project('desktop').use },
		{ name: 'transactions-desktop', testMatch: ['**/transactions.spec.ts', '**/resilience.spec.ts'], grep: transactionListSpecs, use: project('desktop').use },
		{ name: 'transactions-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: transactionListSpecs, use: project('mobile').use },
		{ name: 'dashboard-desktop', testMatch: ['**/dashboard.spec.ts', '**/auth.spec.ts', '**/resilience.spec.ts'], grep: dashboardSpecs, use: project('desktop').use },
		{ name: 'dashboard-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: dashboardSpecs, use: project('mobile').use },
		{ name: 'transactions-details-desktop', testMatch: ['**/transactions.spec.ts', '**/resilience.spec.ts'], grep: transactionDetailSpecs, use: project('desktop').use },
		{ name: 'screening-desktop', testMatch: ['**/screening.spec.ts', '**/resilience.spec.ts', '**/customers.spec.ts'], grep: screeningSearchSpecs, use: project('desktop').use },
		{ name: 'screening-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: screeningSearchSpecs, use: project('mobile').use },
		{ name: 'sar-list-desktop', testMatch: ['**/sar.spec.ts', '**/resilience.spec.ts'], grep: sarListSpecs, use: project('desktop').use },
		{ name: 'sar-list-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: sarListSpecs, use: project('mobile').use },
		{ name: 'sar-editor-desktop', testMatch: ['**/sar.spec.ts', '**/resilience.spec.ts'], grep: sarEditorSpecs, use: project('desktop').use },
		{ name: 'sar-editor-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: sarEditorSpecs, use: project('mobile').use },
		{ name: 'rules-desktop', testMatch: ['**/rules.spec.ts', '**/resilience.spec.ts'], grep: ruleSpecs, use: project('desktop').use },
		{ name: 'rules-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: ruleSpecs, use: project('mobile').use },
		{ name: 'admin-users-desktop', testMatch: ['**/admin.spec.ts', '**/resilience.spec.ts'], grep: userManagementSpecs, use: project('desktop').use },
		{ name: 'admin-users-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: userManagementSpecs, use: project('mobile').use },
		{ name: 'screening-lists-desktop', testMatch: ['**/screening.spec.ts', '**/resilience.spec.ts', '**/transactions.spec.ts'], grep: screeningListSpecs, use: project('desktop').use },
		{ name: 'admin-system-desktop', testMatch: ['**/admin.spec.ts', '**/resilience.spec.ts'], grep: auditSystemSpecs, use: project('desktop').use },
		{ name: 'admin-system-phone', testMatch: ['**/ref-mobile.spec.ts'], grep: auditSystemSpecs, use: project('mobile').use }
	]
});
