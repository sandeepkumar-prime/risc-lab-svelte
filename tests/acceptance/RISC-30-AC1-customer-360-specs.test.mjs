// RISC-30 AC1, the part a file check can prove: the old app's e2e/customers.spec.ts is in the app byte for
// byte (git blob hash at risc-lab cba2465), the profile run selects its "Customer 360" tests except the two
// that land on pages not ported yet (left out by title, RISC-Q82 item 2), and it runs on desktop. That the ten
// pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, runsIn } from './risc29-pages.mjs';
import { e2eRunsProfileConfig, PROFILE_CONFIG, selectedByProfile } from './risc30-profile.mjs';

const SPEC = 'e2e/customers.spec.ts';
const REFERENCE_BLOB = '3c3c84798d83b39f0807775c831c71b6bab53566'; // risc-lab cba2465 e2e/customers.spec.ts

const RUN = [
	'profile header, KPIs and tabs',
	'a sanctioned customer shows the compliance banner',
	'risk assessment explains the weighted factors',
	'accounts are converted with live FX rates from the public API',
	'alerts and cases tabs link through',
	'completing a KYC review moves the next review date',
	'analysts cannot override ratings, freeze accounts or open cases',
	'investigators can freeze and unfreeze an account',
	'compliance officers can override the risk rating with a justification',
	'an unknown customer returns to the list with an explanation'
].map((t) => `Customer 360 ${t}`);

const LEFT_OUT = [
	'header shortcuts open screening and transactions for this customer',
	'investigators can open a case directly from the profile'
].map((t) => `Customer 360 ${t}`);

const CUSTOMER_LIST = [
	'lists all 140 customers, riskiest first',
	'risk chips combine and are announced as toggles',
	'flag chips filter PEP, sanctions, adverse media and review due',
	'KYC, type and segment selects filter the book',
	'search matches names',
	'impossible filter combinations show an empty state'
].map((t) => `Customer list ${t}`);

test('AC1 the old customers e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the profile run selects the ten Customer 360 tests, and not the two left out or the list tests', () => {
	assert.ok(exists(PROFILE_CONFIG), `${PROFILE_CONFIG} is missing`);
	assert.deepEqual(selectedByProfile(RUN), RUN);
	assert.deepEqual(selectedByProfile(LEFT_OUT), []);
	assert.deepEqual(selectedByProfile(CUSTOMER_LIST), []);
});

test('AC1 the customers spec runs on desktop in the profile run, and npm run test:e2e runs that config', () => {
	assert.equal(runsIn(PROFILE_CONFIG, 'desktop', SPEC), true, 'profile run, desktop');
	assert.equal(runsIn(PROFILE_CONFIG, 'mobile', SPEC), false, 'profile run, not mobile');
	assert.ok(e2eRunsProfileConfig(), 'npm run test:e2e runs the main config first and the profile config with &&');
});
