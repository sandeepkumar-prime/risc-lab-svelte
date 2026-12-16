// RISC-12 AC5, the parts a file check can prove: the existing tests are unchanged (each file's git blob
// hash as it was on card/RISC-12 at 5ae4336, before this card's tests), the card's own acceptance tests
// are present, and no @angular or rxjs import or dependency is added. The rest of AC5 (all tests, check,
// e2e type check and build pass) is the pipeline itself on the card's last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { exists, path, root, text } from './files.mjs';

const EXISTING_TESTS = {
	// RISC-15 retired the scaffold heading checks (RISC-Q42); the new forms pinned per RISC-Q43.
	'e2e/home.spec.ts': '1434280b0c35249c64579d48428b12c52e740358', // was f39c67f
	'e2e/mobile.spec.ts': '65d81a491e41def5472d03ddfe17b9cd2fbcdb84', // was 742e554
	'e2e/styles.spec.ts': '83828159faa18e7a1c904db950ce6093cd9969f9',
	'src/lib/components/Icon.svelte.spec.ts': '00f62593364c1ddbd34c89792958fd86d6e714f5',
	'src/lib/core/mock/mock-api.alerts-cases.spec.ts': 'd025d990ad2d2877c817c43aae5f3c9355fec838',
	'src/lib/core/mock/mock-api.auth-dashboard.spec.ts': 'e01fe642137754e0b550a734ef1b2be7623cbe08',
	'src/lib/core/mock/mock-api.compliance.spec.ts': '5c08b4edca192b59e0dd0d89318228031e5e581b',
	'src/lib/core/mock/mock-api.customers.spec.ts': 'b0fe098d255c3fca782978fb70c2868c6375511d',
	'src/lib/core/mock/mock-db.service.spec.ts': '0bd9402dfce8a08a79bc2d84394ca118c1b71465',
	'src/lib/core/mock/seed.spec.ts': '7f9052ac8c624e0918732e66de44ac0a6dd94465',
	'src/lib/core/utils/fuzzy-match.spec.ts': 'a802582d982392543bcb7da2f27ae8e2303f9b00',
	'src/lib/core/utils/risk-scoring.spec.ts': '0206c7f4d0034898268d29ac61ab89ce0770d894',
	'src/lib/core/utils/rule-engine.spec.ts': 'd8f543d022825643d40f70d6020ad694cc8d9e5f',
	'src/lib/core/utils/workflow-prng.spec.ts': 'e5c2a4f678cac745ec784f13bead732604c90946',
	'src/routes/layout.spec.ts': '1694cde46bff418dee45232c3f68b5bbea9d483c',
	'src/testing/AC4-environment.spec.ts': '65e18df7d3b792ff5e754b379912002441e6fcdb',
	'src/testing/api-harness.ts': 'b7407b8fd35bfb717828d193779ff4c4edb07cab',
	'src/testing/vitest-globals.d.ts': 'f3e17e197956f6cfb3eb73eaecb0809285289c2e',
	'tests/acceptance/AC1-core-files.test.mjs': 'd5f77f45ec2407de80ab05008c7bf0fdb8a822c2',
	'tests/acceptance/AC1-project.test.mjs': '016c43c2f2b0b1e481e667c0391172848c4f1275',
	'tests/acceptance/AC2-reference-specs.test.mjs': '48227c36b889740d3f23d7a90bd9df008285ecb0',
	'tests/acceptance/AC2-static-build.test.mjs': '5c834cbaa34c41a98742b396758a99997634af82',
	'tests/acceptance/AC3-core-type-check.test.mjs': '7c1fcf4268896eb3a432f241aa699188a4ffa887',
	'tests/acceptance/AC3-type-checks.test.mjs': 'f2fe27d1a9f9cfa17089029028a5e276bef73603',
	'tests/acceptance/AC4-time-zone-locale.test.mjs': '55b28634f67879822ac02f670ad5e425b2cb0fc7',
	'tests/acceptance/AC4-unit-config.test.mjs': 'e81dc291b9a9b07fa2cb7624d7117bdbe8a8aa63',
	'tests/acceptance/AC5-core-pipeline.test.mjs': '769a172c18ab58d9303545bb434f68ab7d8a105a',
	'tests/acceptance/AC5-e2e-config.test.mjs': '8ab791ecddb2c47d481e87d0c6bdf254fed7f06f',
	'tests/acceptance/AC6-pipeline.test.mjs': '6d8c5c402fa729894e404f326cc42d72d628777a',
	'tests/acceptance/AC7-readme.test.mjs': '660e8b9063009a16116f5f5b340429ad98cb184f',
	'tests/acceptance/RISC-14-AC1-global-stylesheet.test.mjs': '6dbaa451b537f5680d1a0a958f6301a9f2387feb',
	'tests/acceptance/RISC-14-AC1-selectors.test.mjs': '102a82fd0f800381662520c97713c7f840687105',
	'tests/acceptance/files.mjs': 'cfb881d6ea9d85df0a67503533bd6b78936d4fe1',
	'tests/acceptance/fixtures/risc-lab-icon.component.ts': 'c24db7af151ca070ff72ddf7d5295a62322a3b4d',
	'tests/acceptance/fixtures/risc-lab-styles.scss': '10681b61c5d2c105ca5b589d08a9987f0c594069',
	'tests/acceptance/risc8-core.mjs': '5426f1f9fd353b7bb7fea0d75b30329e5d6b34b1',
	'tests/build/AC2-build-output.test.mjs': 'c0318d9e163f7cb0bb84ece15d9e2618f5b1fc57'
};

const CARD_TESTS = [
	'src/acceptance/risc-12/AC1-toast.spec.ts',
	'src/acceptance/risc-12/AC2-confirm.spec.ts',
	'src/acceptance/risc-12/AC3-reference-data.spec.ts',
	'src/acceptance/risc-12/AC4-overlays.svelte.spec.ts'
];

function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) walk(full, out);
		else out.push(full);
	}
	return out;
}

test('AC5 the existing tests are unchanged, byte for byte', () => {
	for (const [file, hash] of Object.entries(EXISTING_TESTS)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} changed`);
	}
});

test('AC5 the card acceptance tests for AC1 to AC4 are present', () => {
	for (const file of CARD_TESTS) assert.ok(exists(file), `${file} is missing`);
});

test('AC5 no @angular or rxjs import under src, and no such dependency', () => {
	const offenders = walk(path('src'))
		.filter((f) => /\.(ts|js|mjs|svelte)$/.test(f))
		.filter((f) => /(from\s+|import\s*\(\s*|import\s+)['"](@angular\/|rxjs)/.test(readFileSync(f, 'utf8')))
		.map((f) => relative(root, f));
	assert.deepEqual(offenders, []);
	const pkg = JSON.parse(text('package.json'));
	const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
	assert.deepEqual(
		deps.filter((d) => d === 'rxjs' || d.startsWith('@angular/')),
		[]
	);
});
