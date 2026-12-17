// RISC-13 AC1, the part a file check can prove: the old app's e2e/onboarding.spec.ts is in the app byte for
// byte (git blob hash at risc-lab cba2465), and the e2e run selects its 14 tests that need no other card.
// "A clean applicant is approved and becomes customer C10141" opens the customer profile (RISC-30): AC1 lets
// it be left out until RISC-30 merges, so this file neither requires nor forbids it. That the selected tests
// pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, e2eRunsOnboardingConfig, MAIN_CONFIG, ONBOARDING_CONFIG, runsIn, selected } from './risc13-onboarding.mjs';

const SPEC = 'e2e/onboarding.spec.ts';
const REFERENCE_BLOB = 'b7a5ef238208345a47783583dc9b13a3a262a744'; // risc-lab cba2465 e2e/onboarding.spec.ts

const WIZARD = [
	'shows four steps and a live preliminary risk panel',
	'identity step validates every field',
	'rejects minors and future dates of birth',
	'detects an e-mail that already belongs to a customer',
	'country list is loaded from the public countries API',
	'switching to a business changes labels, fields and required documents',
	'documents step lists what is still missing and requires consent',
	'declaring PEP status raises the preliminary risk to EDD',
	'back keeps entered data; review summarises everything',
	'a PEP applicant is opened with enhanced due diligence pending',
	'a strong sanctions match blocks onboarding',
	'"Onboard another" starts a fresh wizard',
	'leaving a dirty wizard asks for confirmation',
	'a pristine wizard can be left without a prompt'
].map((t) => `Customer onboarding wizard ${t}`);

test('AC1 the old onboarding e2e spec is in e2e/ byte for byte', () => {
	assert.ok(exists(SPEC), `${SPEC} is missing`);
	assert.equal(blob(SPEC), REFERENCE_BLOB, `${SPEC} differs from risc-lab cba2465`);
});

test('AC1 the e2e run selects the 14 wizard tests that need no other card', () => {
	assert.equal(WIZARD.length, 14);
	assert.deepEqual(selected(WIZARD), WIZARD);
});

test('AC1 the onboarding spec runs on desktop in the onboarding run, and not in the main run', () => {
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', SPEC), true, 'onboarding run, desktop');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'mobile', SPEC), false, 'onboarding run, not mobile');
	assert.equal(runsIn(MAIN_CONFIG, 'desktop', SPEC), false, 'main run, not desktop');
	assert.equal(runsIn(MAIN_CONFIG, 'mobile', SPEC), false, 'main run, not mobile');
	assert.ok(e2eRunsOnboardingConfig(), 'npm run test:e2e runs the main config, then the onboarding config');
});
