// RISC-30 AC2, the part a file check can prove: the old app's other tests that open a profile are in e2e/ byte
// for byte (git blob hash at risc-lab cba2465) and the profile run selects exactly these four of their rows: the
// /customers/C10001 phone check (mobile) and smoke row, the C10141 onboarding test and the global-search test
// (desktop). That the four pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, runsIn } from './risc29-pages.mjs';
import { PROFILE_CONFIG, selectedByProfile } from './risc30-profile.mjs';

const SPECS = {
	'e2e/ref-mobile.spec.ts': '23b25e72014cd92832c9ab59af124ba7e7fbe0a0', // risc-lab cba2465 e2e/mobile.spec.ts
	'e2e/resilience.spec.ts': '8936da6c6af46a3ea748a35cf518fe0bb9227784',
	'e2e/onboarding.spec.ts': 'b7a5ef238208345a47783583dc9b13a3a262a744',
	'e2e/shell-navigation.spec.ts': 'e46366f750c0a1b8f0e40a465d6602ebca51d719'
};

const PHONE = 'Mobile layout /customers/C10001 has no horizontal page scroll';
const SMOKE = 'Smoke: every route renders without errors /customers/C10001';
const C10141 = 'Customer onboarding wizard a clean applicant is approved and becomes customer C10141';
const SEARCH = 'Top bar global search finds customers, alerts and cases and navigates to them';

// Neighbouring rows of the same files, which this card must not take in.
const OTHERS = [
	'Mobile layout /customers has no horizontal page scroll',
	'Mobile layout /customers/onboard has no horizontal page scroll',
	'Smoke: every route renders without errors /customers',
	'Smoke: every route renders without errors /customers/onboard',
	'Customer onboarding wizard a PEP applicant is opened with enhanced due diligence pending',
	'Top bar global search by ID jumps straight to a case',
	'Top bar global search reports when nothing matches'
];

test('AC2 the old phone, resilience, onboarding and shell-navigation specs are in e2e/ byte for byte', () => {
	for (const [file, hash] of Object.entries(SPECS)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
});

test('AC2 the profile run selects the four rows that open a profile, and no neighbouring row', () => {
	assert.ok(exists(PROFILE_CONFIG), `${PROFILE_CONFIG} is missing`);
	assert.deepEqual(selectedByProfile([PHONE, SMOKE, C10141, SEARCH]), [PHONE, SMOKE, C10141, SEARCH]);
	assert.deepEqual(selectedByProfile(OTHERS), []);
});

test('AC2 the phone spec runs on mobile and the other three on desktop in the profile run', () => {
	assert.equal(runsIn(PROFILE_CONFIG, 'mobile', 'e2e/ref-mobile.spec.ts'), true, 'phone spec: mobile');
	assert.equal(runsIn(PROFILE_CONFIG, 'desktop', 'e2e/ref-mobile.spec.ts'), false, 'phone spec: not desktop');
	for (const file of ['e2e/resilience.spec.ts', 'e2e/onboarding.spec.ts', 'e2e/shell-navigation.spec.ts']) {
		assert.equal(runsIn(PROFILE_CONFIG, 'desktop', file), true, `${file}: desktop`);
		assert.equal(runsIn(PROFILE_CONFIG, 'mobile', file), false, `${file}: not mobile`);
	}
});
