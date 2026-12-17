// RISC-29 AC1, the part a file check can prove: the old app's e2e/customers.spec.ts is in the app byte for
// byte (git blob hash at risc-lab cba2465), its six "Customer list" tests are selected by the e2e run, and its
// "Customer 360" tests are not (they wait for RISC-30). That the six pass is the pipeline's "E2E tests" step
// on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, e2eRunsBothConfigs, PAGES_CONFIG, runsIn, selected } from './risc29-pages.mjs';

const SPEC = 'e2e/customers.spec.ts';
const REFERENCE_BLOB = '3c3c84798d83b39f0807775c831c71b6bab53566'; // risc-lab cba2465 e2e/customers.spec.ts

const CUSTOMER_LIST = [
	'lists all 140 customers, riskiest first',
	'risk chips combine and are announced as toggles',
	'flag chips filter PEP, sanctions, adverse media and review due',
	'KYC, type and segment selects filter the book',
	'search matches names',
	'impossible filter combinations show an empty state'
].map((t) => `Customer list ${t}`);

const CUSTOMER_360 = [
	'profile header, KPIs and tabs',
	'a sanctioned customer shows the compliance banner',
	'risk assessment explains the weighted factors',
	'accounts are converted with live FX rates from the public API',
	'alerts and cases tabs link through',
	'header shortcuts open screening and transactions for this customer',
	'completing a KYC review moves the next review date',
	'analysts cannot override ratings, freeze accounts or open cases',
	'investigators can freeze and unfreeze an account',
	'compliance officers can override the risk rating with a justification',
	'investigators can open a case directly from the profile',
	'an unknown customer returns to the list with an explanation'
].map((t) => `Customer 360 ${t}`);

test('AC1 the old customers e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the e2e run selects the six Customer list tests and none of Customer 360', () => {
	assert.deepEqual(selected(CUSTOMER_LIST), CUSTOMER_LIST);
	assert.deepEqual(selected(CUSTOMER_360), []);
});

test('AC1 the customers spec runs on desktop in the pages run, and not in the main run', () => {
	assert.equal(runsIn(PAGES_CONFIG, 'desktop', SPEC), true, 'pages run, desktop');
	assert.equal(runsIn(PAGES_CONFIG, 'mobile', SPEC), false, 'pages run, not mobile');
	assert.equal(runsIn('playwright.config.ts', 'desktop', SPEC), false, 'main run, not desktop');
	assert.equal(runsIn('playwright.config.ts', 'mobile', SPEC), false, 'main run, not mobile');
	assert.ok(e2eRunsBothConfigs(), 'npm run test:e2e runs the main config, then the pages config');
});
