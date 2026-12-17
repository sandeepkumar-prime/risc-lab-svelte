// RISC-16 AC1, the part a file check can prove: the old app's e2e/alerts.spec.ts is in the app byte for byte
// (git blob hash at risc-lab cba2465); the pages run selects its "Alert queue" tests but "clicking an alert ID
// opens its detail page", auth's "a token the API rejects ..." and the /alerts phone check; and it selects
// nothing that waits for slice 2 (Known differences 2 in docs/cards/RISC-16.md). That the selected tests pass is
// the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';
import { blob, e2eRunsBothConfigs, PAGES_CONFIG, pagePatterns, runsIn } from './risc29-pages.mjs';

const SPEC = 'e2e/alerts.spec.ts';
const REFERENCE_BLOB = '21358375933702247466cf376cec313cfbd43f61'; // risc-lab cba2465 e2e/alerts.spec.ts

const QUEUE = [
	'defaults to open alerts, 20 per page, newest first',
	'filters by priority and reflects the filter in the URL',
	'filters by scenario',
	'filters by assignee: me and unassigned',
	'status "All statuses" includes closed and escalated alerts',
	'free-text search narrows results and can be cleared',
	'shows an empty state when nothing matches',
	'sorting by a column header updates order and URL',
	'paginates forwards and backwards and changes page size',
	'filters survive a reload because they live in the URL',
	'bulk-assigns selected alerts to an analyst',
	'select-all selects only open alerts on the current page'
].map((t) => `Alert queue ${t}`);

const INVESTIGATION = [
	'shows why the alert fired, the customer and the triggering activity',
	'breadcrumb returns to the queue',
	'"Assign to me" takes ownership',
	'reassigns through the assignment panel',
	'closing as false positive requires a reason and locks the alert',
	'closing as true positive uses its own reason list',
	'cancelling the close dialog leaves the alert open',
	'escalating to a new case creates it and navigates there',
	'the escalate button is disabled until a case title is entered',
	'analyst notes are saved and listed',
	'an escalated alert links to its case and offers no triage actions',
	'an unknown alert shows a recoverable error state'
].map((t) => `Alert investigation ${t}`);

const ALSO_RUN = ['Authentication a token the API rejects ends the session and explains why', 'Mobile layout /alerts has no horizontal page scroll'];

const SLICE_2 = [
	'Alert queue clicking an alert ID opens its detail page',
	...INVESTIGATION,
	'Authentication returns to the originally requested page after sign-in',
	'Mobile layout /alerts/AL-00051 has no horizontal page scroll',
	'Mobile layout alert triage is possible on a phone'
];

/** The regular expressions of the `alertQueueSpecs` array in playwright.pages.config.ts. */
function alertPatterns() {
	const block = /alertQueueSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(text(PAGES_CONFIG));
	assert.ok(block, `${PAGES_CONFIG} declares alertQueueSpecs`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

/** The titles the pages run selects: its grep is pageSpecs and alertQueueSpecs together. */
function selected(titles) {
	assert.match(text(PAGES_CONFIG), /grep:\s*\[\s*\.\.\.pageSpecs,\s*\.\.\.alertQueueSpecs\s*\]/, 'the pages run greps both lists');
	const patterns = [...pagePatterns(), ...alertPatterns()];
	return titles.filter((t) => patterns.some((p) => p.test(t)));
}

test('AC1 the old alerts e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the spec holds exactly the 13 queue and 12 investigation titles this check names', () => {
	const body = text(SPEC);
	const titles = [...body.matchAll(/^\s*test\('([^']+)'/gm)].map((m) => m[1]);
	const named = [...QUEUE, 'Alert queue clicking an alert ID opens its detail page', ...INVESTIGATION].map((t) => t.replace(/^Alert (queue|investigation) /, ''));
	assert.deepEqual([...titles].sort(), [...named].sort());
});

test('AC1 the pages run selects the twelve queue tests, the rejected-token test and the /alerts phone check', () => {
	assert.deepEqual(selected(QUEUE), QUEUE);
	assert.deepEqual(selected(ALSO_RUN), ALSO_RUN);
});

test('AC1 the pages run selects none of the tests that wait for slice 2', () => {
	assert.deepEqual(selected(SLICE_2), []);
});

test('AC1 the alerts spec runs on desktop in the pages run only; auth runs there too', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', SPEC), true, 'alerts: pages run, desktop');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', SPEC), false, 'alerts: pages run, not mobile');
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', 'e2e/auth.spec.ts'), true, 'auth: pages run, desktop');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', 'e2e/ref-mobile.spec.ts'), true, 'phone spec: pages run, mobile');
	assert.equal(runsIn('playwright.config.ts', 'desktop', SPEC), false, 'alerts: main run, not desktop');
	assert.equal(runsIn('playwright.config.ts', 'mobile', SPEC), false, 'alerts: main run, not mobile');
	assert.ok(e2eRunsBothConfigs(), 'npm run test:e2e runs the main config, then the pages config');
});
