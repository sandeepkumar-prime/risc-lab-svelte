// RISC-28 AC8, the parts a file check can prove: the existing tests are unchanged (each file's git blob hash on
// the card's base, main at 19bd306, or main at 9946ffe for
// the files RISC-15 and RISC-27 added, changed or removed on main after that), every test file in the tree is pinned, the side-by-side records the card's tests compare with are unchanged
// (RISC-14's countryName record; this card's own record of the old badge, timeline, notes and date text, as
// committed in Test design), and the card's acceptance tests are present with names that start with their
// criterion. The rest of AC8 (every test passing, the pipeline green) is the pipeline itself on the last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path } from './files.mjs';

const EXISTING_TESTS = {
	'e2e/auth.spec.ts': '6be7e164a547c0285e8b2cf57653e7537c7b21a5',
	'e2e/fixtures/countries.json': 'aba3c56aad00eee0ed31cfe643579d53408940d6',
	'e2e/fixtures/fx-latest-usd.json': '0b1b56f70f81a41b9d61bf1f28690a047b2738e2',
	'e2e/home.spec.ts': '1434280b0c35249c64579d48428b12c52e740358', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'e2e/mobile.spec.ts': '65d81a491e41def5472d03ddfe17b9cd2fbcdb84', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'e2e/package.json': 'a8409e011c26bfbb25044cd4de60ebd067f6542a',
	'e2e/ref-mobile.spec.ts': '23b25e72014cd92832c9ab59af124ba7e7fbe0a0', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/risc-11-auth-pages.spec.ts': 'd20f92b189b738420a3bbb40fd9c2d5ce93d831d',
	'e2e/risc-11-budget.spec.ts': 'cec1f4ac7201f2018e51a40ae1337378c167bd7a',
	'e2e/risc-11-signed-out-redirect.spec.ts': 'a465bc7e1961cb23116682ac434349de6c6bc9c5', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'e2e/risc-15-budget.spec.ts': 'ddb21fb5cace30b51a0b4a12fd61f27fe5dd77c4', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/risc-15-mobile.spec.ts': 'beb7b8608c5a8135c9e2baecdfc3bd2804df6a56', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/risc-15-routes.spec.ts': '6d17792e85f33481c4ed19df89f3d63f7d831023', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/risc-15-shell.spec.ts': '2821511c8ff48d5fe32cd00d053311eff325749c', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/shell-navigation.spec.ts': 'e46366f750c0a1b8f0e40a465d6602ebca51d719', // main at 9946ffe (added by RISC-15 or RISC-27)
	'e2e/styles.spec.ts': '83828159faa18e7a1c904db950ce6093cd9969f9',
	'e2e/support/fixtures.ts': 'a5d6fefe0ad460024d59875989a56f676ff90ddb',
	'e2e/tsconfig.json': 'c53260b347808ae497dbf62232fbc9fe73ce40bb',
	'playwright.config.ts': '1d42a3c8c38d9c308b23530b4b66efeb3015feb1', // main at 9946ffe (changed by RISC-15 or RISC-27)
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
	'src/acceptance/risc-24/AC1-loading-timings.svelte.spec.ts': '84b9ef0eb42eb58a8881aa8e36b2550ad79f925f',
	'src/acceptance/risc-24/AC2-indicator-follows-requests.svelte.spec.ts': '150b8498a63ac887f29d9648e4b15ac103c6d249',
	'src/acceptance/risc-24/AC3-dashboard-requests.svelte.spec.ts': '5eb4558a96b0dc2603aa42de29916741c1621233',
	'src/acceptance/risc-24/AC4-cancel-search.svelte.spec.ts': '72b9f993779b9b430467d7419910a077ff919c60',
	'src/acceptance/risc-24/AC5-query-helper.spec.ts': 'b3ffdb6d3c12985cbfed5e2cd29bbbe499944ddc',
	'src/acceptance/risc-24/indicator.svelte.ts': 'dd4da5c6d0f67fa264c7110027d2779641eaddad',
	'src/acceptance/risc-24/modules.ts': 'c428adb7eb13b8821441c035af37876ed7541546',
	'src/lib/actions.svelte.spec.ts': 'bfe296f3e28243d728a6408ae89a38ae619126e8',
	'src/lib/components/Avatar.svelte.spec.ts': '987c5260e72ddd38b166a8cc5403aac90a2bcc88',
	'src/lib/components/BarChart.svelte.spec.ts': '6dadf3f55707dab2352ca87e7ca746356a1b8bd6', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/BarChart.under-one.svelte.spec.ts': '51edb077f07c40fa06ed2fb8f5002ce2e8d2b796', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/BarList.svelte.spec.ts': '4db7847d679fadcd80414afeed81997af637c345', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/BarList.under-one.svelte.spec.ts': 'a9e4f4fa630df766f2462950ad81b3967058b650', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/DonutChart.svelte.spec.ts': '2e225662133b64bfb06944009a98fb821eaecf4d', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/EmptyState.svelte.spec.ts': '7a4f150fce44078021f3acecb072b8fb8cc85f1f',
	'src/lib/components/ErrorState.svelte.spec.ts': '11bb68b310784a3241fe67cd35837e1d1dabb020',
	'src/lib/components/Icon.svelte.spec.ts': '00f62593364c1ddbd34c89792958fd86d6e714f5',
	'src/lib/components/LineChart.svelte.spec.ts': '2544430c62fb5281ea6d5c7d377897479f29c446', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/LineChart.under-one.svelte.spec.ts': '47f2efe54b3875451be65c0f7343d1c0bacfe02e', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/components/Modal.escape.svelte.spec.ts': '8cd6d7a0050df56b77d951b9442d7b3f8a837d70',
	'src/lib/components/Modal.svelte.spec.ts': 'b78d9a84823da56f982c91fbcbed5656404fb064',
	'src/lib/components/PageHeader.svelte.spec.ts': 'c9e6400d24c6b38cb939ca2496b5596b99ed2798',
	'src/lib/components/Pagination.svelte.spec.ts': 'c143523dfab446cf355a6db0bdb7c231b2bc1087',
	'src/lib/components/RiskScore.svelte.spec.ts': 'd8b98a3a9568e85af73c953f40351dde9cd005d1',
	'src/lib/components/Skeleton.svelte.spec.ts': 'e2143df8fa56f824d449dff67c9f6b9c3174a84a',
	'src/lib/components/SortHeader.svelte.spec.ts': '0960c4af3021e4682aaaf2218111f6fa494fd7f5',
	'src/lib/components/StatCard.svelte.spec.ts': '7055b040721442e26b0a54c4dc2804a68fcf7861',
	'src/lib/components/Tabs.svelte.spec.ts': '44bab3ba28542aaf50f68a59d18a21142d57da01',
	'src/lib/components/charts.as-old.svelte.spec.ts': '3cfc2f7d6a20ae2dcfb3124e1c8f70ab73398720', // main at 9946ffe (added by RISC-15 or RISC-27)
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
	'src/lib/format.status-label.spec.ts': 'b3ed9af81b86fe60df263d48593cf7dba38273f1', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/format.status-label.tables.spec.ts': '455eada8005e44e0d75f943ec6b399864ef2dfce', // main at 9946ffe (added by RISC-15 or RISC-27)
	'src/lib/transitions.svelte.spec.ts': 'ffd54a8099f7e9436e587fbedf0e2a407ce17485',
	'src/routes/layout.spec.ts': '1694cde46bff418dee45232c3f68b5bbea9d483c',
	// 'src/routes/page.svelte.spec.ts' left out: main removed it with RISC-15 (pull request 10).
	'src/test-helpers/charts.ts': '0d4781bdd133bdb4ccc3d6b62b083194fb9c7b1a', // main at 9946ffe (added by RISC-15 or RISC-27)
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
	'tests/acceptance/RISC-11-AC1-reference-auth-specs.test.mjs': 'a8ac82fca700ddda4f1000d57b63dd4078cfbb21', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'tests/acceptance/RISC-11-AC6-tests-unchanged.test.mjs': '9b36c8d45f38bac79da3f8ace42687749af24ba8', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'tests/acceptance/RISC-12-AC5-tests-unchanged.test.mjs': 'b8444b124464b580721b8011e359b83bc0f5f218', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'tests/acceptance/RISC-14-AC1-global-stylesheet.test.mjs': '6dbaa451b537f5680d1a0a958f6301a9f2387feb',
	'tests/acceptance/RISC-14-AC1-selectors.test.mjs': '102a82fd0f800381662520c97713c7f840687105',
	'tests/acceptance/RISC-15-AC1-reference-shell-specs.test.mjs': '8074cacc07326b80e0b675dc53626a9623a3f79c', // main at 9946ffe (added by RISC-15 or RISC-27)
	'tests/acceptance/RISC-15-AC5-tests-unchanged.test.mjs': '6370426b0db7d5898f8debdf19a2036b88d3b787', // main at 9946ffe (added by RISC-15 or RISC-27)
	'tests/acceptance/RISC-24-AC6-tests-unchanged.test.mjs': '0ddd9a5eb2f8f47a191fc79f82c8c423b58ab87b', // main at 9946ffe (changed by RISC-15 or RISC-27)
	'tests/acceptance/RISC-27-AC6-tests-unchanged.test.mjs': '6cacbb5cdfcdf6bec7eb7d635903e849861af68b', // main at 9946ffe (added by RISC-15 or RISC-27)
	'tests/acceptance/files.mjs': 'cfb881d6ea9d85df0a67503533bd6b78936d4fe1',
	'tests/acceptance/fixtures/risc-lab-icon.component.ts': 'c24db7af151ca070ff72ddf7d5295a62322a3b4d',
	'tests/acceptance/fixtures/risc-lab-styles.scss': '10681b61c5d2c105ca5b589d08a9987f0c594069',
	'tests/acceptance/fixtures/risc-lab-ui.components.ts': 'ad4ec5cff6cb6f94ede430663e3c2a5eb02a21c2',
	'tests/acceptance/risc8-core.mjs': '5426f1f9fd353b7bb7fea0d75b30329e5d6b34b1',
	'tests/build/AC2-build-output.test.mjs': 'c0318d9e163f7cb0bb84ece15d9e2618f5b1fc57',
	'tests/build/RISC-11-AC7-component-styles.test.mjs': 'a64541213ff6017ad3b69b7f2e220f3c6a50877b',
};

// Every record an existing or card test compares with. golden-local-ref.json is this card's own record of the old
// date text in zones other than UTC, added in Build in answer to the two blind reviews, pinned as committed then.
const RECORDS = {
	'docs/cards/RISC-12-sbs/old.jsonl': '94237d6546cdd2b9690b090414d5fdc453fb0f8e',
	'docs/cards/RISC-14-sbs/golden-ref.json': '83fbb1b2957ccb88ec0c000b7fb560bb3f59763f',
	'docs/cards/RISC-24-sbs/golden-ref.json': '6baa21b3dbe5124526c92763861bca46376675d9',
	'docs/cards/RISC-27-review/golden-review.json': '45f11cc18865a21e0fb7ebe79373de8869730662',
	'docs/cards/RISC-27-sbs/golden-ref.json': '5a5666a671fd07d986fb4248debcc7d7fbd5026a',
	'docs/cards/RISC-28-sbs/golden-local-ref.json': 'c1f54801ed18042f81b1907e7c555d7d62b3ee46',
	'docs/cards/RISC-28-sbs/golden-ref.json': '6598e1b9bb4419366d559747f05b30924dcb02be',
};

const OWN_TESTS = [
	'src/acceptance/risc-28/AC1-country-name.spec.ts',
	'src/acceptance/risc-28/AC2-badge.svelte.spec.ts',
	'src/acceptance/risc-28/AC3-timeline.svelte.spec.ts',
	'src/acceptance/risc-28/AC3-timeline-input.svelte.spec.ts',
	'src/acceptance/risc-28/local-time/AC3-local-time.svelte.spec.ts',
	'src/acceptance/risc-28/AC4-notes.svelte.spec.ts',
	'src/acceptance/risc-28/AC4-notes-counter.svelte.spec.ts',
	'src/acceptance/risc-28/AC5-has-role.svelte.spec.ts',
	'src/acceptance/risc-28/AC6-load-state.svelte.spec.ts',
];

/** The git blob hash of a file, as `git hash-object` gives it. */
function blob(file) {
	const body = readFileSync(path(file));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

test('AC8 the existing tests are unchanged', () => {
	const changed = Object.entries(EXISTING_TESTS).filter(([f, h]) => !exists(f) || blob(f) !== h).map(([f]) => f);
	assert.deepEqual(changed, []);
});

// Every test file in the tree, found the way main's test files are: e2e/, tests/, src/acceptance/, src/testing/,
// src/test-helpers/, playwright.config.ts, and any *.spec.ts or *.test.* file. The card's own tests are left out.
const SKIP_DIRS = new Set(['node_modules', '.svelte-kit', 'test-results', 'playwright-report', 'build', '.vite']);
const OWN = (f) => f.startsWith('src/acceptance/risc-28/') || f.startsWith('tests/acceptance/RISC-28-');
function testFiles(dir) {
	const out = [];
	for (const e of readdirSync(path(dir), { withFileTypes: true })) {
		const f = `${dir}/${e.name}`;
		if (e.isDirectory()) {
			if (!SKIP_DIRS.has(e.name)) out.push(...testFiles(f));
		} else if (
			/^(e2e|tests|src\/acceptance|src\/testing|src\/test-helpers)\//.test(f) ||
			/\.spec\.ts$|\.test\.(m?js|ts)$/.test(f)
		) {
			out.push(f);
		}
	}
	return out;
}

test('AC8 every existing test file is pinned', () => {
	const files = ['e2e', 'src', 'tests'].flatMap(testFiles);
	if (exists('playwright.config.ts')) files.push('playwright.config.ts');
	const unpinned = files.filter((f) => !OWN(f) && !(f in EXISTING_TESTS)).sort();
	assert.deepEqual(unpinned, []);
});

test('AC8 the side-by-side records are unchanged', () => {
	const changed = Object.entries(RECORDS).filter(([f, h]) => !exists(f) || blob(f) !== h).map(([f]) => f);
	assert.deepEqual(changed, []);
});

test("AC8 the card's acceptance tests are there, each named after its criterion", () => {
	for (const f of OWN_TESTS) {
		assert.ok(exists(f), f);
		const n = /\/(AC\d+)-/.exec(f)?.[1];
		const body = readFileSync(path(f), 'utf8');
		const names = [...body.matchAll(/\bit(?:\.each\([\s\S]*?\))?\(\s*[`'"](.*?)[`'"]/g)].map((m) => m[1]);
		assert.ok(names.length > 0, `${f} has tests`);
		for (const name of names) assert.ok(name.startsWith(`${n} `), `${f}: "${name}" starts with ${n}`);
	}
});
