// RISC-52 AC2, the part a file check can prove: the old resilience and customers specs are in the app byte for byte
// (git blob hashes at risc-lab cba2465); the case-create project selects their "/cases/new" smoke row and the
// profile's "Open case" spec; RISC-30's profile run still leaves that spec out (RISC-Q105 item 2). That both pass
// is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';
import { blob } from './risc29-pages.mjs';
import { PAGES_CONFIG, PROFILE, PROFILE_CONFIG, PROJECT, SMOKE, patterns, pick, runsIn, selected } from './risc52-case-create.mjs';

const SPECS = {
	'e2e/resilience.spec.ts': '8936da6c6af46a3ea748a35cf518fe0bb9227784', // risc-lab cba2465
	'e2e/customers.spec.ts': '3c3c84798d83b39f0807775c831c71b6bab53566' // risc-lab cba2465
};

test('AC2 the old resilience and customers e2e specs are in e2e/ byte for byte', () => {
	for (const [file, hash] of Object.entries(SPECS)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
});

test('AC2 the specs hold the /cases/new smoke row and the profile\'s "Open case" test', () => {
	assert.match(text('e2e/resilience.spec.ts'), /\['\/cases\/new', \/\^Open a new case\$\/, ''\]/);
	assert.ok(text('e2e/customers.spec.ts').includes("test('investigators can open a case directly from the profile'"));
});

test('AC2 the case-create project selects the smoke row and the profile spec, and no neighbouring row', () => {
	assert.deepEqual(selected([SMOKE, PROFILE]), [SMOKE, PROFILE]);
	assert.deepEqual(
		selected([
			'Smoke: every route renders without errors /customers/C10001',
			'Customer 360 profile header, KPIs and tabs',
			'Customer 360 analysts cannot override ratings, freeze accounts or open cases'
		]),
		[]
	);
});

test('AC2 the case-create project runs resilience.spec.ts and customers.spec.ts', () => {
	for (const file of Object.keys(SPECS)) assert.equal(runsIn(PAGES_CONFIG, PROJECT, file), true, `${PROJECT}: ${file}`);
});

test("AC2 RISC-30's profile run still leaves the profile's \"Open case\" spec out", () => {
	assert.deepEqual(pick(patterns(PROFILE_CONFIG, 'profileSpecs'), [PROFILE]), []);
});
