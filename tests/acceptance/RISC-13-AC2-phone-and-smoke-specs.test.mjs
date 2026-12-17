// RISC-13 AC2, the part a file check can prove: the old app's phone-layout spec (e2e/ref-mobile.spec.ts, the
// reference's mobile.spec.ts, in the app since RISC-15) and its e2e/resilience.spec.ts are in the app byte for
// byte (git blob hashes at risc-lab cba2465), and the e2e run selects their /customers/onboard rows, each in
// its reference project. That both pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists } from './files.mjs';
import { blob, e2eRunsOnboardingConfig, MAIN_CONFIG, ONBOARDING_CONFIG, runsIn, selected } from './risc13-onboarding.mjs';

const RESILIENCE = 'e2e/resilience.spec.ts';
const RESILIENCE_BLOB = '8936da6c6af46a3ea748a35cf518fe0bb9227784'; // risc-lab cba2465 e2e/resilience.spec.ts
const MOBILE = 'e2e/ref-mobile.spec.ts';
const MOBILE_BLOB = '23b25e72014cd92832c9ab59af124ba7e7fbe0a0'; // risc-lab cba2465 e2e/mobile.spec.ts

const PHONE_ROW = 'Mobile layout /customers/onboard has no horizontal page scroll';
const SMOKE_ROW = 'Smoke: every route renders without errors /customers/onboard';

test('AC2 the old resilience and phone-layout specs are in e2e/ byte for byte', () => {
	assert.ok(exists(RESILIENCE), `${RESILIENCE} is missing`);
	assert.equal(blob(RESILIENCE), RESILIENCE_BLOB, `${RESILIENCE} differs from risc-lab cba2465`);
	assert.ok(exists(MOBILE), `${MOBILE} is missing`);
	assert.equal(blob(MOBILE), MOBILE_BLOB, `${MOBILE} differs from risc-lab cba2465`);
});

test('AC2 the e2e run selects the /customers/onboard phone check and smoke row', () => {
	assert.deepEqual(selected([PHONE_ROW, SMOKE_ROW]), [PHONE_ROW, SMOKE_ROW]);
	// The patterns are anchored: the onboard rows only, not a longer path that starts the same way.
	assert.deepEqual(selected([`${PHONE_ROW} on a tablet`, `${SMOKE_ROW}/x`]), []);
});

test('AC2 resilience runs on desktop and the phone spec on mobile in the onboarding run; the main run leaves resilience out', () => {
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', RESILIENCE), true, 'resilience: onboarding run, desktop');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'mobile', RESILIENCE), false, 'resilience: onboarding run, not mobile');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'mobile', MOBILE), true, 'phone spec: onboarding run, mobile');
	assert.equal(runsIn(ONBOARDING_CONFIG, 'desktop', MOBILE), false, 'phone spec: onboarding run, not desktop');
	assert.equal(runsIn(MAIN_CONFIG, 'desktop', RESILIENCE), false, 'resilience: main run, not desktop');
	assert.equal(runsIn(MAIN_CONFIG, 'mobile', RESILIENCE), false, 'resilience: main run, not mobile');
	assert.ok(e2eRunsOnboardingConfig(), 'npm run test:e2e runs the main config, then the onboarding config');
});
