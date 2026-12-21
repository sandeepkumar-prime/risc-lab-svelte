// RISC-56 AC2, the part a file check can prove: the old resilience, phone-layout and customers specs are still byte
// for byte the reference's (risc-lab cba2465); screeningSearchSpecs selects exactly the /screening smoke row (not
// /screening/history or /screening/watchlists, RISC-57's), the /screening phone row and Customer 360's "header
// shortcuts open screening and transactions for this customer"; the smoke and Customer 360 rows run in the
// desktop project and the phone row in the phone project, each on the reference's device. That the three pass is
// the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';
import { blob, runsIn } from './risc29-pages.mjs';
import { PAGES_CONFIG, patterns, pick } from './risc47-case-detail.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts
const CUSTOMERS = 'e2e/customers.spec.ts';
const CUSTOMERS_BLOB = '3c3c84798d83b39f0807775c831c71b6bab53566'; // risc-lab cba2465 e2e/customers.spec.ts
const SCREENING = 'e2e/screening.spec.ts';

const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/cases', '/cases/new', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const MOBILE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];
const SMOKE_ROW = 'Smoke: every route renders without errors /screening';
const PHONE_ROW = 'Mobile layout /screening has no horizontal page scroll';
const CUSTOMER_ROW = 'Customer 360 header shortcuts open screening and transactions for this customer';

const OTHER = [
	'Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape',
	'Keyboard and accessibility basics pages expose a single main landmark and a level-one heading',
	'Fault tolerance API outages show a recoverable error state, and the admin can restore service',
	'Mobile layout alert triage is possible on a phone',
	'Customer 360 investigators can open a case directly from the profile',
	'Customer 360 profile header, KPIs and tabs',
	'Transaction explorer details link to screening the counterparty'
];

function block(name) {
	const config = text(PAGES_CONFIG);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${PAGES_CONFIG}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

test('AC2 the old resilience, phone-layout and customers specs are in e2e/ byte for byte and hold the three rows', () => {
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
	assert.equal(blob(CUSTOMERS), CUSTOMERS_BLOB, `${CUSTOMERS} differs from risc-lab cba2465`);
	assert.match(text(RESILIENCE), /\['\/screening', \/\^Sanctions & PEP screening\$\/, 'Screening · RiskGuard'\]/);
	assert.match(text(MOBILE), /'\/screening'/);
	assert.match(text(CUSTOMERS), /test\('header shortcuts open screening and transactions for this customer'/);
});

test('AC2 screeningSearchSpecs selects the /screening smoke and phone rows and the Customer 360 shortcuts row, and no other row', () => {
	const list = patterns(PAGES_CONFIG, 'screeningSearchSpecs');
	const smoke = ROUTES.map((r) => `Smoke: every route renders without errors ${r}`);
	assert.deepEqual(pick(list, smoke), [SMOKE_ROW]);
	const phone = MOBILE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`);
	assert.deepEqual(pick(list, phone), [PHONE_ROW]);
	assert.deepEqual(pick(list, [CUSTOMER_ROW]), [CUSTOMER_ROW]);
	assert.deepEqual(pick(list, OTHER), []);
});

test('AC2 the smoke and shortcuts rows run in screening-desktop and the phone row in screening-phone, on the reference devices', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'screening-desktop', RESILIENCE), true, 'desktop: resilience.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'screening-desktop', CUSTOMERS), true, 'desktop: customers.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'screening-desktop', MOBILE), false, 'desktop: not ref-mobile.spec.ts');
	assert.equal(runsIn(PAGES_CONFIG, 'screening-phone', MOBILE), true, 'phone: ref-mobile.spec.ts');
	for (const other of [RESILIENCE, CUSTOMERS, SCREENING]) assert.equal(runsIn(PAGES_CONFIG, 'screening-phone', other), false, `phone: not ${other}`);
	assert.match(block('screening-phone'), /grep:\s*screeningSearchSpecs\s*,/, 'phone project greps screeningSearchSpecs');
	assert.doesNotMatch(block('screening-phone'), /grepInvert/);
	assert.match(block('screening-phone'), /use:\s*project\('mobile'\)\.use/, "the main mobile project's use");
	assert.match(block('screening-desktop'), /use:\s*project\('desktop'\)\.use/, "the main desktop project's use");
});
