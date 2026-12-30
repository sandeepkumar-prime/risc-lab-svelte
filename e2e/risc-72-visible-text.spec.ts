// RISC-72: the visible text of the migrated pages matches the old app, spaces included (risk RISC-68).
//
// For each state in STATES below, the test reads the visible text of the page (`document.body.innerText`, every
// rendered space kept, split on line breaks only: nothing trimmed, nothing collapsed) and compares it, line by
// line, with the record taken from the old app, e2e/fixtures/risc-72-visible-text.json. A space Svelte trims at the
// edge of an element, or one it keeps where Angular dropped a whitespace-only node, changes a line, and the test
// names the state and the line.
//
// Each state of STATES is a test of its own: a new browser context (empty storage); the clock installed and held at
// SEED until the user has signed in through the form and the mock database is stored (so both apps seed the same
// times), then running (so the old app's RxJS debounce fires); load the route, at most one action, then read once the
// text has stopped changing. The desktop project runs every state; the mobile project runs the page loads and the
// mobile menu (`mobile: true`).
//
// Every route as each of the three roles is in WALKS: one test per role and size signs in once the same way, then
// loads each route in a fixed order, the clock moved on to a minute of its own before each (SEED + n minutes), and
// reads it as above. Signing in costs far more than loading a page, so this keeps the pipeline inside its limit.
//
// Left out, and only these (agreed in RISC-Q155): SvelteKit's visually hidden route announcer and the toast region
// (hidden before reading), the framework line on Admin > System (RISC-62: replaced by a marker on both sides), the
// digits of a running countdown, and text that is not on screen as text (input values, placeholders, labels for
// assistive technology, tooltips), which innerText does not hold. No listed state shows a running countdown (the
// "05:00 / 04:59" Assess saw on the transaction drawer was its Date & time, seeded a moment apart before the clock was
// held through sign-in), so nothing is masked for it: every time on the pages, hh:mm included, is compared.
//
// Taking the record again (only from risc-lab cba2465, in a commit of its own):
//   1. Clone risc-lab into a scratch folder (never a person's copy), `git checkout cba2465`, Node 18, `npm ci`,
//      `npx ng serve --port 4390`.
//   2. Here: RISC72_CAPTURE=1 BASE_URL=http://localhost:4390 npx playwright test e2e/risc-72-visible-text.spec.ts
//      --project=desktop --project=mobile --workers=1 --retries=0
//   The capture writes each state's text into the record; the record's `meta` says where it came from.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { expect, PASSWORD, test, USERS, type App, type Persona } from './support/fixtures';

// No trace for this spec: recording one (the config's `retain-on-failure` records every test, then drops it on a pass)
// took about two thirds of each state's time and nine tenths of a route walk's, through the clock steps and page
// loads it snapshots. A failure here already names the state and the line that differs.
test.use({ trace: 'off' });

const RECORD = join(__dirname, 'fixtures', 'risc-72-visible-text.json');
const CAPTURE = process.env['RISC72_CAPTURE'] === '1';
const NOW = new Date('2026-12-20T10:00:00Z');
const SEED = new Date('2026-12-20T10:00:30Z');
const FRAMEWORK = '[framework line, RISC-62]';
const FRAMEWORK_LINES = ['Angular 15 · NgModules · RxJS 7', 'SvelteKit 3 · Svelte 5'];
const CONTROLS = 'main button:visible, main [role=tab]:visible, main summary:visible';

interface State {
	/** The record's key for this state. */
	id: string;
	/** Who is signed in; none for a signed-out state. */
	as?: Persona;
	route: string;
	/** A tab clicked by its name. */
	tab?: string;
	/** A control in main clicked by its name (its aria-label, else its text), the nth of that name. */
	click?: string;
	nth?: number;
	/** A second control in main, clicked by its name once the first click (or tab) has settled, the nth of that name. */
	then?: string;
	thenNth?: number;
	/** A top-bar menu opened. */
	menu?: 'Account menu' | 'Notifications';
	/** Any other one action. */
	act?: (page: Page) => Promise<void>;
	/** Run in the mobile project too (`mobileOnly`: there only). */
	mobile?: true;
	mobileOnly?: true;
}

interface Record {
	meta: { [key: string]: string };
	desktop: { [id: string]: string[] };
	mobile: { [id: string]: string[] };
}

const signIn = (page: Page, email: string, password: string) => async () => {
	await page.getByLabel('Work email').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
};
const search = (query: string) => async (page: Page) => {
	await page.getByRole('combobox').or(page.getByPlaceholder(/search/i)).first().fill(query);
};
const screen = (name: string) => async (page: Page) => {
	await page.locator('main input').first().fill(name);
	await page.locator('main button[type=submit], main button:has-text("Screen")').first().click();
};

/** The fixed list of states (from RISC-72 Assess's sweeps of both apps). AC1 refers to this list and to WALKS. */
const STATES: State[] = [
	// Page loads, desktop and mobile (Assess sweep 1): the signed-out login page, and two signed-in pages kept here as a
	// test each because AC3 puts its faults into them. Every other route as each role is in WALKS below.
	{ id: 'signed out /login', route: '/login', mobile: true },
	{ id: 'officer /alerts/AL-00006', as: 'officer', route: '/alerts/AL-00006', mobile: true },
	{ id: 'admin /admin', as: 'admin', route: '/admin', mobile: true },
	// Each tab but the first (Assess sweep 1), desktop.
	{ id: 'officer /alerts/AL-00051 tab Transactions 1', as: 'officer', route: '/alerts/AL-00051', tab: 'Transactions 1' },
	{ id: 'officer /alerts/AL-00051 tab Notes 0', as: 'officer', route: '/alerts/AL-00051', tab: 'Notes 0' },
	{ id: 'officer /alerts/AL-00051 tab History 1', as: 'officer', route: '/alerts/AL-00051', tab: 'History 1' },
	{ id: 'officer /alerts/AL-00006 tab Transactions 3', as: 'officer', route: '/alerts/AL-00006', tab: 'Transactions 3' },
	{ id: 'officer /alerts/AL-00006 tab Notes 1', as: 'officer', route: '/alerts/AL-00006', tab: 'Notes 1' },
	{ id: 'officer /alerts/AL-00006 tab History 2', as: 'officer', route: '/alerts/AL-00006', tab: 'History 2' },
	{ id: 'officer /cases/CS-02051 tab Transactions 0', as: 'officer', route: '/cases/CS-02051', tab: 'Transactions 0' },
	{ id: 'officer /cases/CS-02051 tab Notes 0', as: 'officer', route: '/cases/CS-02051', tab: 'Notes 0' },
	{ id: 'officer /cases/CS-02051 tab Evidence 0', as: 'officer', route: '/cases/CS-02051', tab: 'Evidence 0' },
	{ id: 'officer /cases/CS-02051 tab Timeline 2', as: 'officer', route: '/cases/CS-02051', tab: 'Timeline 2' },
	{ id: 'officer /cases/CS-02005 tab Transactions 6', as: 'officer', route: '/cases/CS-02005', tab: 'Transactions 6' },
	{ id: 'officer /cases/CS-02005 tab Notes 0', as: 'officer', route: '/cases/CS-02005', tab: 'Notes 0' },
	{ id: 'officer /cases/CS-02005 tab Evidence 1', as: 'officer', route: '/cases/CS-02005', tab: 'Evidence 1' },
	{ id: 'officer /cases/CS-02005 tab Timeline 4', as: 'officer', route: '/cases/CS-02005', tab: 'Timeline 4' },
	{ id: 'officer /customers/C10001 tab Risk assessment', as: 'officer', route: '/customers/C10001', tab: 'Risk assessment' },
	{ id: 'officer /customers/C10001 tab Accounts 3', as: 'officer', route: '/customers/C10001', tab: 'Accounts 3' },
	{ id: 'officer /customers/C10001 tab KYC documents 3', as: 'officer', route: '/customers/C10001', tab: 'KYC documents 3' },
	{ id: 'officer /customers/C10001 tab Alerts 2', as: 'officer', route: '/customers/C10001', tab: 'Alerts 2' },
	{ id: 'officer /customers/C10001 tab Cases 0', as: 'officer', route: '/customers/C10001', tab: 'Cases 0' },
	{ id: 'officer /customers/C10020 tab Risk assessment', as: 'officer', route: '/customers/C10020', tab: 'Risk assessment' },
	{ id: 'officer /customers/C10020 tab Accounts 2', as: 'officer', route: '/customers/C10020', tab: 'Accounts 2' },
	{ id: 'officer /customers/C10020 tab KYC documents 3', as: 'officer', route: '/customers/C10020', tab: 'KYC documents 3' },
	{ id: 'officer /customers/C10020 tab Alerts 3', as: 'officer', route: '/customers/C10020', tab: 'Alerts 3' },
	{ id: 'officer /customers/C10020 tab Cases 1', as: 'officer', route: '/customers/C10020', tab: 'Cases 1' },
	{ id: 'analyst /alerts/AL-00051 tab Transactions 1', as: 'analyst', route: '/alerts/AL-00051', tab: 'Transactions 1' },
	{ id: 'analyst /alerts/AL-00051 tab Notes 0', as: 'analyst', route: '/alerts/AL-00051', tab: 'Notes 0' },
	{ id: 'analyst /alerts/AL-00051 tab History 1', as: 'analyst', route: '/alerts/AL-00051', tab: 'History 1' },
	// The account and notification menus (Assess sweep 1), desktop.
	{ id: 'officer /dashboard +Account menu', as: 'officer', route: '/dashboard', menu: 'Account menu' },
	{ id: 'officer /dashboard +Notifications', as: 'officer', route: '/dashboard', menu: 'Notifications' },
	{ id: 'admin /dashboard +Account menu', as: 'admin', route: '/dashboard', menu: 'Account menu' },
	{ id: 'admin /dashboard +Notifications', as: 'admin', route: '/dashboard', menu: 'Notifications' },
	{ id: 'analyst /dashboard +Account menu', as: 'analyst', route: '/dashboard', menu: 'Account menu' },
	{ id: 'analyst /dashboard +Notifications', as: 'analyst', route: '/dashboard', menu: 'Notifications' },
	// Each enabled button, tab and summary in main, clicked once from a fresh load (Assess sweep 2), desktop.
	{ id: 'admin /dashboard [Refresh]', as: 'admin', route: '/dashboard', click: 'Refresh' },
	{ id: 'admin /alerts [Refresh]', as: 'admin', route: '/alerts', click: 'Refresh' },
	{ id: 'admin /alerts [ALERT]', as: 'admin', route: '/alerts', click: 'ALERT' },
	{ id: 'admin /alerts [CUSTOMER]', as: 'admin', route: '/alerts', click: 'CUSTOMER' },
	{ id: 'admin /alerts [PRIORITY]', as: 'admin', route: '/alerts', click: 'PRIORITY' },
	{ id: 'admin /alerts [AMOUNT]', as: 'admin', route: '/alerts', click: 'AMOUNT' },
	{ id: 'admin /alerts [STATUS]', as: 'admin', route: '/alerts', click: 'STATUS' },
	{ id: 'admin /alerts [CREATED]', as: 'admin', route: '/alerts', click: 'CREATED' },
	{ id: 'admin /alerts [DUE]', as: 'admin', route: '/alerts', click: 'DUE' },
	{ id: 'admin /alerts [Next page]', as: 'admin', route: '/alerts', click: 'Next page' },
	{ id: 'admin /alerts/AL-00051 [Assign to me]', as: 'admin', route: '/alerts/AL-00051', click: 'Assign to me' },
	{ id: 'admin /alerts/AL-00051 [Close as false positive]', as: 'admin', route: '/alerts/AL-00051', click: 'Close as false positive' },
	{ id: 'admin /alerts/AL-00051 [Close as true positive]', as: 'admin', route: '/alerts/AL-00051', click: 'Close as true positive' },
	{ id: 'admin /alerts/AL-00051 [Escalate to case]', as: 'admin', route: '/alerts/AL-00051', click: 'Escalate to case' },
	{ id: 'admin /alerts/AL-00051 [Overview]', as: 'admin', route: '/alerts/AL-00051', click: 'Overview' },
	{ id: 'admin /alerts/AL-00051 [Transactions 1]', as: 'admin', route: '/alerts/AL-00051', click: 'Transactions 1' },
	{ id: 'admin /alerts/AL-00051 [Notes 0]', as: 'admin', route: '/alerts/AL-00051', click: 'Notes 0' },
	{ id: 'admin /alerts/AL-00051 [History 1]', as: 'admin', route: '/alerts/AL-00051', click: 'History 1' },
	{ id: 'admin /alerts/AL-00006 [Overview]', as: 'admin', route: '/alerts/AL-00006', click: 'Overview' },
	{ id: 'admin /alerts/AL-00006 [Transactions 3]', as: 'admin', route: '/alerts/AL-00006', click: 'Transactions 3' },
	{ id: 'admin /alerts/AL-00006 [Notes 1]', as: 'admin', route: '/alerts/AL-00006', click: 'Notes 1' },
	{ id: 'admin /alerts/AL-00006 [History 2]', as: 'admin', route: '/alerts/AL-00006', click: 'History 2' },
	{ id: 'admin /cases [Table]', as: 'admin', route: '/cases', click: 'Table' },
	{ id: 'admin /cases [Board]', as: 'admin', route: '/cases', click: 'Board' },
	{ id: 'admin /cases [CASE]', as: 'admin', route: '/cases', click: 'CASE' },
	{ id: 'admin /cases [SUBJECT]', as: 'admin', route: '/cases', click: 'SUBJECT' },
	{ id: 'admin /cases [PRIORITY]', as: 'admin', route: '/cases', click: 'PRIORITY' },
	{ id: 'admin /cases [STATUS]', as: 'admin', route: '/cases', click: 'STATUS' },
	{ id: 'admin /cases [EXPOSURE]', as: 'admin', route: '/cases', click: 'EXPOSURE' },
	{ id: 'admin /cases [UPDATED]', as: 'admin', route: '/cases', click: 'UPDATED' },
	{ id: 'admin /cases [DUE]', as: 'admin', route: '/cases', click: 'DUE' },
	{ id: 'admin /cases [Next page]', as: 'admin', route: '/cases', click: 'Next page' },
	{ id: 'admin /cases/CS-02051 [Submit for QA review]', as: 'admin', route: '/cases/CS-02051', click: 'Submit for QA review' },
	{ id: 'admin /cases/CS-02051 [Close (no action)]', as: 'admin', route: '/cases/CS-02051', click: 'Close (no action)' },
	{ id: 'admin /cases/CS-02051 [Overview]', as: 'admin', route: '/cases/CS-02051', click: 'Overview' },
	{ id: 'admin /cases/CS-02051 [Transactions 0]', as: 'admin', route: '/cases/CS-02051', click: 'Transactions 0' },
	{ id: 'admin /cases/CS-02051 [Notes 0]', as: 'admin', route: '/cases/CS-02051', click: 'Notes 0' },
	{ id: 'admin /cases/CS-02051 [Evidence 0]', as: 'admin', route: '/cases/CS-02051', click: 'Evidence 0' },
	{ id: 'admin /cases/CS-02051 [Timeline 2]', as: 'admin', route: '/cases/CS-02051', click: 'Timeline 2' },
	{ id: 'admin /cases/CS-02051 [Edit]', as: 'admin', route: '/cases/CS-02051', click: 'Edit' },
	{ id: 'admin /cases/CS-02051 [Draft SAR]', as: 'admin', route: '/cases/CS-02051', click: 'Draft SAR' },
	{ id: 'admin /cases/new [Create case]', as: 'admin', route: '/cases/new', click: 'Create case' },
	{ id: 'admin /customers [Critical]', as: 'admin', route: '/customers', click: 'Critical' },
	{ id: 'admin /customers [High]', as: 'admin', route: '/customers', click: 'High' },
	{ id: 'admin /customers [Medium]', as: 'admin', route: '/customers', click: 'Medium' },
	{ id: 'admin /customers [Low]', as: 'admin', route: '/customers', click: 'Low' },
	{ id: 'admin /customers [PEP]', as: 'admin', route: '/customers', click: 'PEP' },
	{ id: 'admin /customers [Sanctions hit]', as: 'admin', route: '/customers', click: 'Sanctions hit' },
	{ id: 'admin /customers [Adverse media]', as: 'admin', route: '/customers', click: 'Adverse media' },
	{ id: 'admin /customers [Review due ≤ 30 days]', as: 'admin', route: '/customers', click: 'Review due ≤ 30 days' },
	{ id: 'admin /customers [CUSTOMER]', as: 'admin', route: '/customers', click: 'CUSTOMER' },
	{ id: 'admin /customers [RISK]', as: 'admin', route: '/customers', click: 'RISK' },
	{ id: 'admin /customers [SEGMENT]', as: 'admin', route: '/customers', click: 'SEGMENT' },
	{ id: 'admin /customers [COUNTRY]', as: 'admin', route: '/customers', click: 'COUNTRY' },
	{ id: 'admin /customers [KYC]', as: 'admin', route: '/customers', click: 'KYC' },
	{ id: 'admin /customers [NEXT REVIEW]', as: 'admin', route: '/customers', click: 'NEXT REVIEW' },
	{ id: 'admin /customers [Next page]', as: 'admin', route: '/customers', click: 'Next page' },
	{ id: 'admin /customers/C10001 [Complete KYC review]', as: 'admin', route: '/customers/C10001', click: 'Complete KYC review' },
	{ id: 'admin /customers/C10001 [Open case]', as: 'admin', route: '/customers/C10001', click: 'Open case' },
	{ id: 'admin /customers/C10001 [Overview]', as: 'admin', route: '/customers/C10001', click: 'Overview' },
	{ id: 'admin /customers/C10001 [Risk assessment]', as: 'admin', route: '/customers/C10001', click: 'Risk assessment' },
	{ id: 'admin /customers/C10001 [Accounts 3]', as: 'admin', route: '/customers/C10001', click: 'Accounts 3' },
	{ id: 'admin /customers/C10001 [KYC documents 3]', as: 'admin', route: '/customers/C10001', click: 'KYC documents 3' },
	{ id: 'admin /customers/C10001 [Alerts 2]', as: 'admin', route: '/customers/C10001', click: 'Alerts 2' },
	{ id: 'admin /customers/C10001 [Cases 0]', as: 'admin', route: '/customers/C10001', click: 'Cases 0' },
	{ id: 'admin /transactions [Export CSV]', as: 'admin', route: '/transactions', click: 'Export CSV' },
	{ id: 'admin /transactions [Flagged by monitoring 522 Click to show only flagged]', as: 'admin', route: '/transactions', click: 'Flagged by monitoring 522 Click to show only flagged' },
	{ id: 'admin /transactions [More filters]', as: 'admin', route: '/transactions', click: 'More filters' },
	{ id: 'admin /transactions [WIRE]', as: 'admin', route: '/transactions', click: 'WIRE' },
	{ id: 'admin /transactions [ACH]', as: 'admin', route: '/transactions', click: 'ACH' },
	{ id: 'admin /transactions [CARD]', as: 'admin', route: '/transactions', click: 'CARD' },
	{ id: 'admin /transactions [CASH]', as: 'admin', route: '/transactions', click: 'CASH' },
	{ id: 'admin /transactions [CHECK]', as: 'admin', route: '/transactions', click: 'CHECK' },
	{ id: 'admin /transactions [CRYPTO]', as: 'admin', route: '/transactions', click: 'CRYPTO' },
	{ id: 'admin /transactions [Last 7 days]', as: 'admin', route: '/transactions', click: 'Last 7 days' },
	{ id: 'admin /transactions [Last 30 days]', as: 'admin', route: '/transactions', click: 'Last 30 days' },
	{ id: 'admin /transactions [Last 90 days]', as: 'admin', route: '/transactions', click: 'Last 90 days' },
	{ id: 'admin /transactions [DATE]', as: 'admin', route: '/transactions', click: 'DATE' },
	{ id: 'admin /transactions [ID]', as: 'admin', route: '/transactions', click: 'ID' },
	{ id: 'admin /transactions [CUSTOMER]', as: 'admin', route: '/transactions', click: 'CUSTOMER' },
	{ id: 'admin /transactions [CHANNEL]', as: 'admin', route: '/transactions', click: 'CHANNEL' },
	{ id: 'admin /transactions [COUNTERPARTY]', as: 'admin', route: '/transactions', click: 'COUNTERPARTY' },
	{ id: 'admin /transactions [AMOUNT]', as: 'admin', route: '/transactions', click: 'AMOUNT' },
	{ id: 'admin /transactions [Next page]', as: 'admin', route: '/transactions', click: 'Next page' },
	{ id: 'admin /screening [Screen]', as: 'admin', route: '/screening', click: 'Screen' },
	{ id: 'admin /screening [Silva Yusuf]', as: 'admin', route: '/screening', click: 'Silva Yusuf' },
	{ id: 'admin /screening [Aisha Lbedev]', as: 'admin', route: '/screening', click: 'Aisha Lbedev' },
	{ id: 'admin /screening [ANANYA CABELLO]', as: 'admin', route: '/screening', click: 'ANANYA CABELLO' },
	{ id: 'admin /screening [Kuznetsov Petroleum LLC]', as: 'admin', route: '/screening', click: 'Kuznetsov Petroleum LLC' },
	{ id: 'admin /screening [OFAC SDN]', as: 'admin', route: '/screening', click: 'OFAC SDN' },
	{ id: 'admin /screening [UN Consolidated]', as: 'admin', route: '/screening', click: 'UN Consolidated' },
	{ id: 'admin /screening [EU Sanctions]', as: 'admin', route: '/screening', click: 'EU Sanctions' },
	{ id: 'admin /screening [UK HMT]', as: 'admin', route: '/screening', click: 'UK HMT' },
	{ id: 'admin /screening [PEP]', as: 'admin', route: '/screening', click: 'PEP' },
	{ id: 'admin /screening [Reset form]', as: 'admin', route: '/screening', click: 'Reset form' },
	{ id: 'admin /screening/history [RUN]', as: 'admin', route: '/screening/history', click: 'RUN' },
	{ id: 'admin /screening/history [SCREENED NAME]', as: 'admin', route: '/screening/history', click: 'SCREENED NAME' },
	{ id: 'admin /screening/history [MATCHES]', as: 'admin', route: '/screening/history', click: 'MATCHES' },
	{ id: 'admin /screening/history [TOP SCORE]', as: 'admin', route: '/screening/history', click: 'TOP SCORE' },
	{ id: 'admin /screening/history [DECISION]', as: 'admin', route: '/screening/history', click: 'DECISION' },
	{ id: 'admin /screening/history [ANALYST]', as: 'admin', route: '/screening/history', click: 'ANALYST' },
	{ id: 'admin /screening/history [WHEN]', as: 'admin', route: '/screening/history', click: 'WHEN' },
	{ id: 'admin /screening/history [Next page]', as: 'admin', route: '/screening/history', click: 'Next page' },
	{ id: 'admin /screening/watchlists [OFAC SDN US Treasury Specially Designated Nationals]', as: 'admin', route: '/screening/watchlists', click: 'OFAC SDN US Treasury Specially Designated Nationals' },
	{ id: 'admin /screening/watchlists [UN Consolidated UN Security Council sanctions]', as: 'admin', route: '/screening/watchlists', click: 'UN Consolidated UN Security Council sanctions' },
	{ id: 'admin /screening/watchlists [EU Sanctions EU consolidated financial sanctions]', as: 'admin', route: '/screening/watchlists', click: 'EU Sanctions EU consolidated financial sanctions' },
	{ id: 'admin /screening/watchlists [UK HMT UK OFSI consolidated list]', as: 'admin', route: '/screening/watchlists', click: 'UK HMT UK OFSI consolidated list' },
	{ id: 'admin /screening/watchlists [PEP Politically exposed persons & associates]', as: 'admin', route: '/screening/watchlists', click: 'PEP Politically exposed persons & associates' },
	{ id: 'admin /rules/R001 [Run backtest]', as: 'admin', route: '/rules/R001', click: 'Run backtest' },
	{ id: 'admin /sar [Draft 4]', as: 'admin', route: '/sar', click: 'Draft 4' },
	{ id: 'admin /sar [In review 2]', as: 'admin', route: '/sar', click: 'In review 2' },
	{ id: 'admin /sar [Approved 5]', as: 'admin', route: '/sar', click: 'Approved 5' },
	{ id: 'admin /sar [Filed 18]', as: 'admin', route: '/sar', click: 'Filed 18' },
	{ id: 'admin /sar [Returned 0]', as: 'admin', route: '/sar', click: 'Returned 0' },
	{ id: 'admin /sar [SAR]', as: 'admin', route: '/sar', click: 'SAR' },
	{ id: 'admin /sar [SUBJECT]', as: 'admin', route: '/sar', click: 'SUBJECT' },
	{ id: 'admin /sar [STATUS]', as: 'admin', route: '/sar', click: 'STATUS' },
	{ id: 'admin /sar [AMOUNT]', as: 'admin', route: '/sar', click: 'AMOUNT' },
	{ id: 'admin /sar [UPDATED]', as: 'admin', route: '/sar', click: 'UPDATED' },
	{ id: 'admin /sar [Next page]', as: 'admin', route: '/sar', click: 'Next page' },
	{ id: 'admin /sar/SAR-00501 [Submit for review]', as: 'admin', route: '/sar/SAR-00501', click: 'Submit for review' },
	{ id: 'admin /sar/SAR-00501 [Structuring / smurfing]', as: 'admin', route: '/sar/SAR-00501', click: 'Structuring / smurfing' },
	{ id: 'admin /sar/SAR-00501 [Trade-based money laundering]', as: 'admin', route: '/sar/SAR-00501', click: 'Trade-based money laundering' },
	{ id: 'admin /sar/SAR-00501 [Funnel account activity]', as: 'admin', route: '/sar/SAR-00501', click: 'Funnel account activity' },
	{ id: 'admin /sar/SAR-00501 [Rapid movement of funds]', as: 'admin', route: '/sar/SAR-00501', click: 'Rapid movement of funds' },
	{ id: 'admin /sar/SAR-00501 [Shell company layering]', as: 'admin', route: '/sar/SAR-00501', click: 'Shell company layering' },
	{ id: 'admin /sar/SAR-00501 [Sanctions evasion]', as: 'admin', route: '/sar/SAR-00501', click: 'Sanctions evasion' },
	{ id: 'admin /sar/SAR-00501 [Terrorist financing]', as: 'admin', route: '/sar/SAR-00501', click: 'Terrorist financing' },
	{ id: 'admin /sar/SAR-00501 [Elder financial exploitation]', as: 'admin', route: '/sar/SAR-00501', click: 'Elder financial exploitation' },
	{ id: 'admin /sar/SAR-00501 [Account takeover fraud]', as: 'admin', route: '/sar/SAR-00501', click: 'Account takeover fraud' },
	{ id: 'admin /sar/SAR-00501 [Unexplained wealth]', as: 'admin', route: '/sar/SAR-00501', click: 'Unexplained wealth' },
	{ id: 'admin /sar/SAR-00501 [Add subject]', as: 'admin', route: '/sar/SAR-00501', click: 'Add subject' },
	{ id: 'admin /sar/SAR-00528 [Return to preparer]', as: 'admin', route: '/sar/SAR-00528', click: 'Return to preparer' },
	{ id: 'admin /sar/SAR-00528 [Approve]', as: 'admin', route: '/sar/SAR-00528', click: 'Approve' },
	{ id: 'admin /admin/audit [Export page]', as: 'admin', route: '/admin/audit', click: 'Export page' },
	{ id: 'admin /admin/audit [Next page]', as: 'admin', route: '/admin/audit', click: 'Next page' },
	{ id: 'admin /admin/system [Instant]', as: 'admin', route: '/admin/system', click: 'Instant' },
	{ id: 'admin /admin/system [Slow network]', as: 'admin', route: '/admin/system', click: 'Slow network' },
	{ id: 'admin /admin/system [Flaky]', as: 'admin', route: '/admin/system', click: 'Flaky' },
	{ id: 'admin /admin/system [Apply settings]', as: 'admin', route: '/admin/system', click: 'Apply settings' },
	{ id: 'admin /admin/system [Reset]', as: 'admin', route: '/admin/system', click: 'Reset' },
	{ id: 'admin /screening/watchlists [LISTED PARTY]', as: 'admin', route: '/screening/watchlists', click: 'LISTED PARTY' },
	{ id: 'admin /screening/watchlists [LIST]', as: 'admin', route: '/screening/watchlists', click: 'LIST' },
	{ id: 'admin /screening/watchlists [PROGRAMME]', as: 'admin', route: '/screening/watchlists', click: 'PROGRAMME' },
	{ id: 'admin /screening/watchlists [COUNTRY]', as: 'admin', route: '/screening/watchlists', click: 'COUNTRY' },
	{ id: 'admin /screening/watchlists [LISTED]', as: 'admin', route: '/screening/watchlists', click: 'LISTED' },
	{ id: 'admin /screening/watchlists [Next page]', as: 'admin', route: '/screening/watchlists', click: 'Next page' },
	// Login and form errors, search, screening, empty lists, the transaction drawer, the mobile menu (Assess sweep 3).
	{ id: 'signed out /login [Sign in] empty', route: '/login', act: (p) => p.getByRole('button', { name: 'Sign in', exact: true }).click() },
	{ id: 'signed out /login wrong password', route: '/login', act: (p) => signIn(p, 'arjun.mehta@riskguard.demo', 'nope')() },
	{ id: 'signed out /login inactive user', route: '/login', act: (p) => signIn(p, 'tom.becker@riskguard.demo', 'demo123')() },
	{ id: 'admin global search Ah', as: 'admin', route: '/dashboard', act: search('Ah') },
	{ id: 'admin global search C1000', as: 'admin', route: '/dashboard', act: search('C1000') },
	{ id: 'admin global search CS-020', as: 'admin', route: '/dashboard', act: search('CS-020') },
	{ id: 'admin global search zzzz', as: 'admin', route: '/dashboard', act: search('zzzz') },
	{ id: 'admin /cases/new submitted empty', as: 'admin', route: '/cases/new', act: (p) => p.locator('main button[type=submit], main button:has-text("Create")').last().click() },
	{ id: 'admin /customers/onboard next with nothing filled', as: 'admin', route: '/customers/onboard', act: (p) => p.locator('main button:has-text("Next"), main button:has-text("Continue")').first().click() },
	{ id: 'admin /screening Abdul Karimov', as: 'admin', route: '/screening', act: screen('Abdul Karimov') },
	{ id: 'admin /screening Ahmed', as: 'admin', route: '/screening', act: screen('Ahmed') },
	{ id: 'admin /screening Nobody Here', as: 'admin', route: '/screening', act: screen('Nobody Here') },
	{ id: 'admin /alerts?status=closed', as: 'admin', route: '/alerts?status=closed' },
	{ id: 'admin /customers?q=zzzz', as: 'admin', route: '/customers?q=zzzz' },
	{ id: 'admin /cases?q=zzzz', as: 'admin', route: '/cases?q=zzzz' },
	{ id: 'admin /transactions?q=zzzz', as: 'admin', route: '/transactions?q=zzzz' },
	{ id: 'admin /sar?status=returned', as: 'admin', route: '/sar?status=returned' },
	{ id: 'admin /transactions first row opened', as: 'admin', route: '/transactions', act: (p) => p.locator('table tbody tr').first().click() },
	{ id: 'officer /dashboard mobile menu opened', as: 'officer', route: '/dashboard', act: (p) => p.getByRole('button', { name: /menu/i }).first().click(), mobileOnly: true }
];

/** Every route of the app (25 pages, an unknown customer, a path that does not exist). */
const ROUTES = [
	'/dashboard', '/alerts', '/alerts/AL-00051', '/alerts/AL-00006', '/cases', '/cases/CS-02051', '/cases/CS-02005',
	'/cases/new', '/customers', '/customers/C10001', '/customers/C10020', '/customers/onboard', '/transactions',
	'/screening', '/screening/history', '/screening/watchlists', '/rules', '/rules/R001', '/rules/R002', '/sar',
	'/sar/SAR-00501', '/sar/SAR-00528', '/admin', '/admin/audit', '/admin/system', '/customers/C99999', '/nowhere'
];
const WALK_PERSONAS = ['officer', 'admin', 'analyst'] as const;

/**
 * The route walks (RISC-72 Verify, 2026-12-28): every route as each of the three roles, at desktop and mobile size,
 * that STATES does not load on its own. One browser per role and size signs in once and loads each route in turn, in
 * this order (signing in per state would take the pipeline past its limit). Before each route the clock moves on to
 * a minute of its own (SEED + n minutes), the same on the old app and the new, then runs while the page loads.
 */
const WALKS = WALK_PERSONAS.map((as) => {
	const loaded = new Set(STATES.filter((s) => s.as === as && s.mobile && !s.tab && !s.click && !s.menu && !s.act).map((s) => s.route));
	return { as, states: ROUTES.filter((r) => !loaded.has(r)).map((route) => ({ id: `${as} ${route}`, route })) };
});

/**
 * The click walks (RISC-72 Verify, 2026-12-28, and the operator's note): every other button in a page's main area,
 * found by listing the buttons, tabs and summaries in main on every page and every record (all 249 alerts, 55 cases,
 * 29 SARs, 140 customers, 10 rules) as each of the three roles, on the old app and the new (the same list on both).
 * Each tab of every alert, case and customer was listed too, as the Administrator. Here are the ones STATES does not
 * click: the buttons a record shows only in some statuses, each clicked on a record in that status, onboarding's step
 * buttons, and the buttons in main that a first click or tab brings up (a dialog in main, a pager's Previous page, a
 * filter's Clear, a result's decision, an account's Freeze or Unfreeze), each clicked second. Disabled buttons are not
 * states: a click does nothing. Desktop, as the Administrator (every one of them is shown to the Administrator).
 *
 * One browser per walk signs in once, the clock held, as the route walks do; the local storage it has then (the mock
 * database just seeded) is put back before each state, so a click that changes a record leaves the next state as it
 * found it. Before each state the clock moves on to a minute of its own (SEED + n minutes).
 */
const admin = (route: string, click: string, more: Partial<State> = {}): State => {
	const second = more.then ? ` [${more.then}]` : '';
	const first = more.tab ? ` tab ${more.tab}` : ` [${click}]`;
	return { id: `admin ${route}${first}${second}`, as: 'admin', route, click: more.tab ? undefined : click, ...more };
};
/** The rule's first numeric threshold moved one step, down unless it is at its minimum (a change Discard and Publish need). */
const nudge = async (page: Page) => {
	const input = page.locator('main input[type=number]').first();
	const [value, min] = await input.evaluate((el: HTMLInputElement) => [Number(el.value), Number(el.min)]);
	await input.fill(String(value > min ? value - 1 : value + 1));
};
const CLICK_WALKS: { name: string; states: State[] }[] = [
	{
		name: 'buttons a case or SAR shows only in some statuses, and onboarding steps',
		states: [
			admin('/cases/CS-02053', 'Approve closure'), // pending review
			admin('/cases/CS-02053', 'Escalate for SAR'),
			admin('/cases/CS-02053', 'Return to investigator'),
			admin('/cases/CS-02010', 'Close case'), // SAR filed
			admin('/cases/CS-02005', 'Close without SAR'), // escalated
			admin('/cases/CS-02005', 'Mark SAR filed'),
			admin('/cases/CS-02007', 'Reopen case'), // closed
			admin('/sar/SAR-00503', 'File with regulator'), // approved
			admin('/customers/onboard', '1 Identity'),
			admin('/customers/onboard', '2 Business profile'),
			admin('/customers/onboard', '3 Documents & account'),
			admin('/customers/onboard', '4 Review'),
			admin('/cases/CS-02051', 'Edit', { then: 'Save summary' }),
			admin('/cases/CS-02051', 'Edit', { then: 'Cancel' }),
			admin('/cases/CS-02005', '', { tab: 'Evidence 1', then: 'Remove source_of_funds_letter.pdf' }),
			admin('/sar/SAR-00501', 'Add subject', { then: 'Remove subject' }),
			admin('/sar/SAR-00501', 'Structuring / smurfing', { then: 'Save draft' }),
			admin('/customers/C10001', 'Open case', { then: 'Change' }),
			// Discard and Publish are disabled until the rule is changed: a threshold moved one step first.
			{ id: 'admin /rules/R001 threshold changed [Discard]', as: 'admin', route: '/rules/R001', act: nudge, then: 'Discard' },
			{ id: 'admin /rules/R001 threshold changed [Publish v2]', as: 'admin', route: '/rules/R001', act: nudge, then: 'Publish v2' }
		]
	},
	{
		name: 'buttons a dialog, a tab or a result in main brings up',
		states: [
			admin('/alerts/AL-00051', 'Close as false positive', { then: 'Close alert' }),
			admin('/alerts/AL-00051', 'Close as false positive', { then: 'Cancel' }),
			admin('/alerts/AL-00051', 'Close as false positive', { then: 'Close' }),
			admin('/alerts/AL-00051', 'Close as true positive', { then: 'Close alert' }),
			admin('/alerts/AL-00051', 'Escalate to case', { then: 'Create new case' }),
			admin('/alerts/AL-00051', 'Escalate to case', { then: 'Escalate' }),
			admin('/alerts/AL-00051', 'Escalate to case', { then: 'Cancel' }),
			admin('/alerts/AL-00051', 'Escalate to case', { then: 'Close' }),
			admin('/customers/C10001', '', { tab: 'Risk assessment', then: 'Override rating' }),
			admin('/customers/C10001', '', { tab: 'Accounts 3', then: 'Freeze' }),
			admin('/customers/C10024', '', { tab: 'Accounts 3', then: 'Unfreeze' }), // a customer with a frozen account
			admin('/screening', 'Silva Yusuf', { then: 'No match' }),
			admin('/screening', 'Silva Yusuf', { then: 'Escalate' }),
			admin('/screening', 'Silva Yusuf', { then: 'Confirm true match' })
		]
	},
	{
		name: "a pager's Previous page and a filter's Clear",
		states: [
			...['/alerts', '/cases', '/customers', '/transactions', '/sar', '/screening/history', '/screening/watchlists', '/admin/audit'].map((r) =>
				admin(r, 'Next page', { then: 'Previous page' })
			),
			admin('/customers', 'Critical', { then: 'Clear (1)' }),
			admin('/transactions', 'WIRE', { then: 'Clear (1)' }),
			admin('/transactions', 'Flagged by monitoring 522 Click to show only flagged', { then: 'Flagged by monitoring 522 Showing flagged only · click to clear' }),
			admin('/sar', 'Draft 4', { then: 'Clear' })
		]
	}
];

/** The page's visible text, the announcer and the toast region hidden, as lines (split on line breaks only). */
async function visibleText(page: Page): Promise<string> {
	return page.evaluate(() => {
		const hide = [...document.querySelectorAll<HTMLElement>('#svelte-announcer, .toasts')];
		const before = hide.map((e) => e.style.display);
		hide.forEach((e) => (e.style.display = 'none'));
		const text = document.body.innerText;
		hide.forEach((e, i) => (e.style.display = before[i]));
		return text;
	});
}

function masked(text: string, state: State): string[] {
	let out = text;
	for (const line of FRAMEWORK_LINES) out = out.split(line).join(FRAMEWORK);
	return out.split('\n');
}

// A dialog or drawer in either app (the transaction drawer is a dialog too).
const OVERLAYS = '[role=dialog], [role=alertdialog], .modal-backdrop';

/**
 * True when no dialog or drawer is opening or closing: no finite animation runs in the page. Both apps animate their
 * dialogs on the browser's own clock (Angular's @fade, Svelte's in:/out: transitions, both Web Animations), not on the
 * test's, and a closing dialog stays in the page, its text in innerText, until its animation ends. Endless animations
 * (a spinner) are not counted.
 */
async function atRest(page: Page): Promise<boolean> {
	return page.evaluate(() =>
		document.getAnimations().every((a) => a.playState !== 'running' || !Number.isFinite(Number(a.effect?.getComputedTiming().endTime)))
	);
}

/**
 * Waits until the text has not changed over four steps of the clock (a second of page time), with no dialog or drawer
 * opening or closing at any of them, then returns it.
 */
async function settled(page: Page): Promise<string> {
	let last = '';
	let same = 0;
	for (let i = 0; i < 60; i++) {
		await page.clock.runFor(250);
		await page.waitForTimeout(40);
		const text = await visibleText(page);
		if (text === last && text.trim() !== '' && (await atRest(page))) {
			if (++same >= 4) return text;
		} else same = 0;
		last = text;
	}
	throw new Error('the page text did not settle');
}

/** The control in main whose aria-label, else text, is `name` (the nth of them). */
async function control(page: Page, name: string, nth = 0) {
	let seen = -1;
	for (const el of await page.locator(CONTROLS).all()) {
		const label = ((await el.getAttribute('aria-label')) || (await el.innerText()) || '').trim().replace(/\s+/g, ' ');
		if (label === name && ++seen === nth) return el;
	}
	throw new Error(`no control named "${name}" (#${nth}) in main`);
}

/** The clock installed and held at SEED from the login page until `as` is signed in and the mock database stored. */
async function signInHeld(page: Page, app: App, as?: Persona): Promise<void> {
	await page.clock.install({ time: NOW });
	await page.clock.pauseAt(SEED);
	await page.goto('/login');
	await expect(page.getByLabel('Work email')).toBeVisible();
	if (as) {
		const user = USERS[as];
		await page.getByLabel('Work email').fill(user.email);
		await page.getByLabel('Password').fill(PASSWORD);
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		const signedIn = async () => /\/dashboard/.test(page.url()) && (await app.readStorage('riskguard.mockdb')) !== null;
		for (let i = 0; i < 100 && !(await signedIn()); i++) await page.clock.runFor(100);
		expect(await signedIn(), 'signed in, the mock database stored').toBe(true);
	}
}

/** Brings the page to the state and returns its masked text. */
async function reach(page: Page, app: App, state: State): Promise<string[]> {
	// The clock. Times on the pages are drawn from it: the mock database seeds itself from it (the old app and the new
	// may do so at different moments of starting and signing in). So it stands still at SEED, moved only by this
	// test, from the first page until the user is signed in and the database is stored: every run, old app or new,
	// seeds the same times to the millisecond. Then it runs, so timers and the old app's RxJS debounce work.
	await signInHeld(page, app, state.as);
	await page.clock.resume();
	if (new URL(page.url()).pathname + new URL(page.url()).search !== state.route) await page.goto(state.route);
	return actOn(page, state);
}

/** From the loaded route: waits for it to settle, makes the state's action (and its second click), returns the text. */
async function actOn(page: Page, state: State): Promise<string[]> {
	await settled(page);
	if (state.tab) await page.getByRole('tab', { name: state.tab, exact: true }).click();
	if (state.click) await clickAndWait(page, await control(page, state.click, state.nth));
	if (state.menu) await page.getByRole('button', { name: state.menu }).first().click();
	if (state.act) await state.act(page);
	if (state.then) {
		await settled(page);
		await clickAndWait(page, await control(page, state.then, state.thenNth));
	}
	return masked(await settled(page), state);
}

/**
 * Clicks a control. A control inside a dialog or drawer (Close, Cancel, a confirm) closes it: wait on the real clock
 * until the control is gone from the page with its dialog, up to 2 s (a dialog that stays open, a required comment
 * missing, is then read as it is). settled() afterwards waits until no dialog or drawer is still opening or closing.
 */
async function clickAndWait(page: Page, el: Locator): Promise<void> {
	const inOverlay = await el.evaluate((e, sel) => e.closest(sel) !== null, OVERLAYS);
	await el.click();
	if (inOverlay) await el.waitFor({ state: 'detached', timeout: 2_000 }).catch(() => undefined);
}

/** The first line that differs, said the way a person reads it; null when the texts match. */
function difference(id: string, expected: string[], actual: string[]): string | null {
	const n = Math.max(expected.length, actual.length);
	for (let i = 0; i < n; i++) {
		if (expected[i] !== actual[i]) {
			const show = (l: string | undefined) => (l === undefined ? '(no line)' : JSON.stringify(l));
			return `${id}: line ${i + 1} differs: old app ${show(expected[i])}, new app ${show(actual[i])}`;
		}
	}
	return null;
}

function readRecord(): Record {
	return JSON.parse(readFileSync(RECORD, 'utf8')) as Record;
}

/** Capture mode: writes the state's text into the record, with where it came from. */
function capture(page: Page, project: 'desktop' | 'mobile', id: string, actual: string[]): void {
	const record: Record = existsSync(RECORD) ? readRecord() : { meta: {}, desktop: {}, mobile: {} };
	record.meta = {
		source: 'risc-lab cba2465 (Angular 15), ng serve on Node 18, from a scratch clone',
		baseURL: process.env['BASE_URL'] ?? '',
		browser: `${page.context().browser()?.browserType().name()} ${page.context().browser()?.version()}`,
		command: 'RISC72_CAPTURE=1 BASE_URL=<old app> npx playwright test e2e/risc-72-visible-text.spec.ts --project=desktop --project=mobile --workers=1 --retries=0',
		clock: NOW.toISOString(),
		taken: new Date().toISOString().slice(0, 10)
	};
	record[project][id] = actual;
	writeFileSync(RECORD, JSON.stringify(record, null, 1) + '\n');
}

function statesFor(project: string): State[] {
	return STATES.filter((s) => (project === 'mobile' ? s.mobile || s.mobileOnly : !s.mobileOnly));
}

test.describe('AC1 visible text of each state matches the old app', () => {
	test.describe.configure({ retries: 0 });
	for (const state of STATES) {
		test(`AC1 ${state.id}`, async ({ page, app }, testInfo) => {
			const project = testInfo.project.name as 'desktop' | 'mobile';
			test.skip(!statesFor(project).includes(state), `not a ${project} state`);
			const actual = await reach(page, app, state);
			if (CAPTURE) return capture(page, project, state.id, actual);
			const expected = readRecord()[project][state.id];
			expect(expected, `${state.id}: the record has this state`).toBeDefined();
			expect(difference(state.id, expected, actual), 'the first line that differs').toBeNull();
			expect(actual).toEqual(expected);
		});
	}

	test('AC1 the record holds every state of the table, and no other', async ({}, testInfo) => {
		test.skip(CAPTURE, 'the record is being taken');
		const project = testInfo.project.name as 'desktop' | 'mobile';
		const record = readRecord();
		expect(record.meta.source).toMatch(/^risc-lab cba2465 /);
		const clicks = project === 'desktop' ? CLICK_WALKS.flatMap((w) => w.states.map((s) => s.id)) : [];
		const ids = [...statesFor(project).map((s) => s.id), ...WALKS.flatMap((w) => w.states.map((s) => s.id)), ...clicks];
		expect(Object.keys(record[project]).sort()).toEqual(ids.sort());
	});
});

test.describe('AC1 every route as each role, one browser signed in per role and size', () => {
	test.describe.configure({ retries: 0 });
	for (const walk of WALKS) {
		test(`AC1 every route as the ${walk.as}, signed in once (${walk.states.length} routes)`, async ({ page, app }, testInfo) => {
			test.setTimeout(600_000);
			const project = testInfo.project.name as 'desktop' | 'mobile';
			await test.step(`${walk.as} signs in, the clock held`, () => signInHeld(page, app, walk.as));
			const record = CAPTURE ? null : readRecord();
			for (const [n, state] of walk.states.entries()) {
				await test.step(state.id, async () => {
					const minute = new Date(SEED.getTime() + (n + 1) * 60_000);
					const now = await page.evaluate(() => Date.now());
					expect(now, `${state.id}: the page clock is still before its minute`).toBeLessThan(minute.getTime());
					await page.clock.pauseAt(minute);
					await page.clock.resume();
					await page.goto(state.route);
					const actual = masked(await settled(page), { id: state.id, route: state.route });
					if (CAPTURE) return capture(page, project, state.id, actual);
					const expected = record![project][state.id];
					expect.soft(expected, `${state.id}: the record has this state`).toBeDefined();
					expect.soft(difference(state.id, expected ?? [], actual), 'the first line that differs').toBeNull();
				});
			}
		});
	}
});

test.describe('AC1 each other button in main, one browser signed in per walk, its storage put back before each', () => {
	test.describe.configure({ retries: 0 });
	test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'desktop states'));
	for (const walk of CLICK_WALKS) {
		test(`AC1 ${walk.name} (${walk.states.length} states)`, async ({ page, app }) => {
			test.setTimeout(600_000);
			await test.step('admin signs in, the clock held', () => signInHeld(page, app, 'admin'));
			const stored = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
			expect(Object.keys(stored), 'the mock database is stored').toContain('riskguard.mockdb');
			const record = CAPTURE ? null : readRecord();
			for (const [n, state] of walk.states.entries()) {
				await test.step(state.id, async () => {
					const minute = new Date(SEED.getTime() + (n + 1) * 60_000);
					const now = await page.evaluate(() => Date.now());
					expect(now, `${state.id}: the page clock is still before its minute`).toBeLessThan(minute.getTime());
					await page.evaluate((items) => {
						localStorage.clear();
						for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
					}, stored);
					await page.clock.pauseAt(minute);
					await page.clock.resume();
					await page.goto(state.route);
					const actual = await actOn(page, state);
					if (CAPTURE) return capture(page, 'desktop', state.id, actual);
					const expected = record!.desktop[state.id];
					expect.soft(expected, `${state.id}: the record has this state`).toBeDefined();
					expect.soft(difference(state.id, expected ?? [], actual), 'the first line that differs').toBeNull();
				});
			}
		});
	}
});

test.describe('AC1 times are compared, not masked', () => {
	test.describe.configure({ retries: 0 });
	test.skip(CAPTURE, 'the record is being taken');
	test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'desktop states'));

	// The drawer's Date & time drawn as mm:HH instead of HH:mm (09:44 shown as 44:09): the comparison names the state
	// and the line. A mask over hh:mm times would hide this; only a running countdown's digits may be left out.
	test("AC1 a changed time format in the transaction drawer's Date & time is named by state and line", async ({ page, app }) => {
		const state = STATES.find((s) => s.id === 'admin /transactions first row opened')!;
		const actual = await reach(page, app, state);
		const expected = readRecord().desktop[state.id];
		expect(difference(state.id, expected, actual)).toBeNull();
		const when = page.locator('dt', { hasText: /^Date & time$/ }).locator('xpath=following-sibling::dd[1]');
		await expect(when).toBeVisible();
		const swapped = await when.evaluate((dd) => {
			const before = dd.textContent ?? '';
			dd.textContent = before.replace(/(\d\d):(\d\d)$/, '$2:$1');
			return dd.textContent !== before;
		});
		expect(swapped).toBe(true);
		const broken = masked(await settled(page), state);
		const found = difference(state.id, expected, broken);
		expect(found).toMatch(/^admin \/transactions first row opened: line \d+ differs: old app ".*, \d\d:\d\d"/);
	});

	test('AC1 a changed time format in the transactions table is named by state and line', async ({ page, app }) => {
		const state = STATES.find((s) => s.id === 'admin /transactions first row opened')!;
		const actual = await reach(page, app, state);
		const expected = readRecord().desktop[state.id];
		expect(difference(state.id, expected, actual)).toBeNull();
		const time = page.locator('table tbody tr td .muted.small').first();
		await expect(time).toHaveText(/^\d\d:\d\d$/);
		await time.evaluate((el) => (el.textContent = (el.textContent ?? '').replace(/^(\d\d):(\d\d)$/, '$2:$1')));
		const broken = masked(await settled(page), state);
		const found = difference(state.id, expected, broken);
		expect(found).toMatch(/^admin \/transactions first row opened: line \d+ differs: /);
	});
});

test.describe('AC3 the comparison fails when a space is lost or added', () => {
	test.describe.configure({ retries: 0 });
	test.skip(CAPTURE, 'the record is being taken');
	test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'desktop states'));

	test('AC3 a space lost at the edge of an element (RISC-36 counterparty chips) is named by state and line', async ({ page, app }) => {
		const state = STATES.find((s) => s.id === 'officer /alerts/AL-00006')!;
		const actual = await reach(page, app, state);
		const expected = readRecord().desktop[state.id];
		expect(difference(state.id, expected, actual)).toBeNull();
		// Svelte's rule put back: whitespace at the start and end of an element's text is dropped.
		const trimmed = await page.evaluate(() => {
			let n = 0;
			const walk = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
			while (walk.nextNode()) {
				const t = walk.currentNode as Text;
				const edge = (t === t.parentNode!.lastChild && /\s$/.test(t.data)) || (t === t.parentNode!.firstChild && /^\s/.test(t.data));
				if (t.data.trim() && edge) {
					t.data = t.data.trim();
					n++;
				}
			}
			return n;
		});
		expect(trimmed).toBeGreaterThan(0);
		const broken = masked(await settled(page), state);
		const found = difference(state.id, expected, broken);
		expect(found).toMatch(/^officer \/alerts\/AL-00006: line \d+ differs: /);
		expect(found).toContain('🇧🇾 BY🇩🇪 DE');
	});

	test('AC3 a space added before an element (RISC-61 You chip) is named by state and line', async ({ page, app }) => {
		const state = STATES.find((s) => s.id === 'admin /admin')!;
		const actual = await reach(page, app, state);
		const expected = readRecord().desktop[state.id];
		expect(difference(state.id, expected, actual)).toBeNull();
		// RISC-61's fault put back: a space between the signed-in user's name and the You chip.
		const you = page.locator('main .chip', { hasText: /^You$/ }).first();
		await expect(you).toBeVisible();
		await you.evaluate((chip) => chip.before(document.createTextNode(' ')));
		const broken = masked(await settled(page), state);
		const found = difference(state.id, expected, broken);
		expect(found).toMatch(/^admin \/admin: line \d+ differs: /);
		expect(found).toContain(' You');
	});
});
