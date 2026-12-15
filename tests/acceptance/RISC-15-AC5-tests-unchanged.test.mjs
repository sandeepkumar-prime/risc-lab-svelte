// RISC-15 AC5, the parts a file check can prove: the existing tests are unchanged (git blob hash on
// main at 40e15b8, this card's base), except the three scaffold heading checks the person retired in
// RISC-Q42 (e2e/home.spec.ts loses its heading test, e2e/mobile.spec.ts its heading line, and
// src/routes/page.svelte.spec.ts goes with the page it tested); and the card's acceptance tests are
// present with names that start with their criterion. The rest of AC5 (check, e2e type check, build,
// every test passing) is the pipeline itself on the card's last commit.
// Not pinned here: RISC-11-AC1, RISC-11-AC6 and RISC-12-AC5, which pin the state this card changes;
// how they change is the person's answer (docs/cards/RISC-15.md, Test design).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const RETIRED = {
	'e2e/home.spec.ts': '1434280b0c35249c64579d48428b12c52e740358', // was f39c67f
	'e2e/mobile.spec.ts': '65d81a491e41def5472d03ddfe17b9cd2fbcdb84' // was 742e554
};
const REMOVED = ['src/routes/page.svelte.spec.ts'];

const EXISTING_TESTS = {
	'e2e/auth.spec.ts': '6be7e164a547c0285e8b2cf57653e7537c7b21a5',
	'e2e/fixtures/countries.json': 'aba3c56aad00eee0ed31cfe643579d53408940d6',
	'e2e/fixtures/fx-latest-usd.json': '0b1b56f70f81a41b9d61bf1f28690a047b2738e2',
	'e2e/package.json': 'a8409e011c26bfbb25044cd4de60ebd067f6542a',
	'e2e/risc-11-auth-pages.spec.ts': 'd20f92b189b738420a3bbb40fd9c2d5ce93d831d',
	'e2e/risc-11-budget.spec.ts': 'cec1f4ac7201f2018e51a40ae1337378c167bd7a',
	'e2e/risc-11-signed-out-redirect.spec.ts': 'a465bc7e1961cb23116682ac434349de6c6bc9c5',
	'e2e/styles.spec.ts': '83828159faa18e7a1c904db950ce6093cd9969f9',
	'e2e/support/fixtures.ts': 'a5d6fefe0ad460024d59875989a56f676ff90ddb',
	'e2e/tsconfig.json': 'c53260b347808ae497dbf62232fbc9fe73ce40bb',
	'src/acceptance/risc-11/AC2-session.svelte.spec.ts': 'cc3881f9d8b5392172a5fc2634500447ae6da797',
	'src/acceptance/risc-11/AC3-request-layer.svelte.spec.ts': 'f44cbc8f2511ea2d4a87b2e815ae6c0551fadc3d',
	'src/acceptance/risc-11/AC4-confirm-leave.svelte.spec.ts': '3701b02e643f315efc6f8b834f0fe25aba5c7f12',
	'src/acceptance/risc-11/AC4-guards.svelte.spec.ts': '2e7b9dfcb9385975988e424dd0a82ce17587e719',
	'src/acceptance/risc-11/AC4-return-url.svelte.spec.ts': 'cd5ba565f6ea592f10dfa365f41c2747deef5311',
	'src/acceptance/risc-11/modules.ts': '75fbddd234c5c3bd79344f4829ac7d1b8a30deec',
	'src/acceptance/risc-12/AC1-toast.spec.ts': 'f2aa0aeae08bde79dcba5c7222ad8dc11cd02ab8',
	'src/acceptance/risc-12/AC2-confirm.spec.ts': '1427c90499f89e64212ce817cc823e4853abf76c',
	'src/acceptance/risc-12/AC3-reference-data.spec.ts': '3f517f2bc196a80a60a9cd26eaf99601075b2f0f',
	'src/acceptance/risc-12/AC4-overlays.svelte.spec.ts': '6f3fc4bc0db85896a64551e5d159bcbff29e2f19',
	'src/acceptance/risc-12/adapter-new.ts': 'cc66abdccadc3be4ed70ce4a3a5b1e6803b08e27',
	'src/acceptance/risc-12/adapter.ts': '9e451c791e01ac4887f893c7e3aff98b52fc89b2',
	'src/acceptance/risc-12/countries.json': 'aba3c56aad00eee0ed31cfe643579d53408940d6',
	'src/acceptance/risc-12/fx-latest-usd.json': '0b1b56f70f81a41b9d61bf1f28690a047b2738e2',
	'src/acceptance/risc-12/golden.ts': '18f1c9941a43e1db243845d28be70dfcd228c8cc',
	'src/acceptance/risc-12/old.jsonl': '94237d6546cdd2b9690b090414d5fdc453fb0f8e',
	'src/acceptance/risc-12/scenarios.ts': 'e60cd19892880c2227885c91937fc7dc1b4f5fe1',
	'src/lib/actions.svelte.spec.ts': 'bfe296f3e28243d728a6408ae89a38ae619126e8',
	'src/lib/components/Avatar.svelte.spec.ts': '987c5260e72ddd38b166a8cc5403aac90a2bcc88',
	'src/lib/components/EmptyState.svelte.spec.ts': '7a4f150fce44078021f3acecb072b8fb8cc85f1f',
	'src/lib/components/ErrorState.svelte.spec.ts': '11bb68b310784a3241fe67cd35837e1d1dabb020',
	'src/lib/components/Icon.svelte.spec.ts': '00f62593364c1ddbd34c89792958fd86d6e714f5',
	'src/lib/components/Modal.escape.svelte.spec.ts': '8cd6d7a0050df56b77d951b9442d7b3f8a837d70',
	'src/lib/components/Modal.svelte.spec.ts': 'b78d9a84823da56f982c91fbcbed5656404fb064',
	'src/lib/components/PageHeader.svelte.spec.ts': 'c9e6400d24c6b38cb939ca2496b5596b99ed2798',
	'src/lib/components/Pagination.svelte.spec.ts': 'c143523dfab446cf355a6db0bdb7c231b2bc1087',
	'src/lib/components/RiskScore.svelte.spec.ts': 'd8b98a3a9568e85af73c953f40351dde9cd005d1',
	'src/lib/components/Skeleton.svelte.spec.ts': 'e2143df8fa56f824d449dff67c9f6b9c3174a84a',
	'src/lib/components/SortHeader.svelte.spec.ts': '0960c4af3021e4682aaaf2218111f6fa494fd7f5',
	'src/lib/components/StatCard.svelte.spec.ts': '7055b040721442e26b0a54c4dc2804a68fcf7861',
	'src/lib/components/Tabs.svelte.spec.ts': '44bab3ba28542aaf50f68a59d18a21142d57da01',
	'src/lib/components/old-ui.svelte.spec.ts': 'f5e3d807f4f24f828264fec903386f268d1f944e',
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
	'src/lib/format.edges.spec.ts': '0ed8994ee05f38fdbd92af559f79a6be5895aa60',
	'src/lib/format.side-by-side.spec.ts': '4786bc0b7683825b7d6d4f44be1d14134ea21ca5',
	'src/lib/format.spec.ts': 'b8d5a1186c5096965a898dd7c54d12aefc0e2c4f',
	'src/lib/transitions.svelte.spec.ts': 'ffd54a8099f7e9436e587fbedf0e2a407ce17485',
	'src/routes/layout.spec.ts': '1694cde46bff418dee45232c3f68b5bbea9d483c',
	'src/test-helpers/ui.ts': '936a00c0f98cafb6b95ed8c8387c292402594f1b',
	'src/testing/AC4-environment.spec.ts': '65e18df7d3b792ff5e754b379912002441e6fcdb',
	'src/testing/api-harness.ts': 'b7407b8fd35bfb717828d193779ff4c4edb07cab',
	'src/testing/tsconfig.json': 'afb6f3aab7c9a281231e0696f3775dc30141dac9',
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
	'tests/acceptance/fixtures/risc-lab-ui.components.ts': 'ad4ec5cff6cb6f94ede430663e3c2a5eb02a21c2',
	'tests/acceptance/risc8-core.mjs': '5426f1f9fd353b7bb7fea0d75b30329e5d6b34b1',
	'tests/build/AC2-build-output.test.mjs': 'c0318d9e163f7cb0bb84ece15d9e2618f5b1fc57',
	'tests/build/RISC-11-AC7-component-styles.test.mjs': 'a64541213ff6017ad3b69b7f2e220f3c6a50877b'
};

// Acceptance tests named "ACn ..." with n the criterion; the reference specs keep their own names.
const CARD_TESTS = [
	'tests/acceptance/RISC-15-AC1-reference-shell-specs.test.mjs',
	'e2e/risc-15-shell.spec.ts',
	'e2e/risc-15-mobile.spec.ts',
	'tests/acceptance/RISC-15-AC5-tests-unchanged.test.mjs',
	'e2e/risc-15-budget.spec.ts',
	'e2e/risc-15-routes.spec.ts'
];

function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

test('AC5 the existing tests are unchanged, byte for byte', () => {
	for (const [file, hash] of Object.entries(EXISTING_TESTS)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} changed`);
	}
});

test('AC5 only the three retired heading checks are gone, and nothing else of their files', () => {
	for (const [file, hash] of Object.entries(RETIRED)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from its retired form`);
		assert.doesNotMatch(text(file), /toHaveText\('RiskGuard'\)/, `${file} still checks the RiskGuard heading`);
	}
	for (const file of REMOVED) assert.ok(!exists(file), `${file} is still there`);
	assert.match(text('e2e/home.spec.ts'), /test\('AC5 desktop runs at 1440x900, en-US, UTC, on port 4317 or BASE_URL'/);
	assert.match(text('e2e/mobile.spec.ts'), /test\('AC5 home page loads on mobile \(Pixel 7\), en-US, UTC'/);
});

test('AC5 the card acceptance tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(['`]([^'`]+)['`]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-6] /, `${file}: "${name}"`);
	}
});
