// RISC-27 AC6, the parts a file check can prove: the existing tests are unchanged (no diff against main's tip),
// the recorded files of the side-by-side that AC1 and AC4
// compare with are byte-identical to the Plan commit 17e77c3 (so a build cannot regenerate the record to
// match itself), and the card's own tests are present with names that start with their criterion. The rest
// of AC6 (the existing and new tests passing, the pipeline green on the latest commit) is the pipeline itself.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { exists, path, root, text } from './files.mjs';

// Every existing test. None may change on this card; they are compared with main's tip at test time, so a change
// main made for an earlier card does not count against this one.
const EXISTING_TESTS = [
	'e2e/auth.spec.ts',
	'e2e/fixtures/countries.json',
	'e2e/fixtures/fx-latest-usd.json',
	'e2e/home.spec.ts',
	'e2e/mobile.spec.ts',
	'e2e/package.json',
	'e2e/risc-11-auth-pages.spec.ts',
	'e2e/risc-11-budget.spec.ts',
	'e2e/risc-11-signed-out-redirect.spec.ts',
	'e2e/styles.spec.ts',
	'e2e/support/fixtures.ts',
	'e2e/tsconfig.json',
	'src/acceptance/risc-11/AC2-session.svelte.spec.ts',
	'src/acceptance/risc-11/AC3-request-layer.svelte.spec.ts',
	'src/acceptance/risc-11/AC4-confirm-leave.svelte.spec.ts',
	'src/acceptance/risc-11/AC4-guards.svelte.spec.ts',
	'src/acceptance/risc-11/AC4-return-url.svelte.spec.ts',
	'src/acceptance/risc-11/modules.ts',
	'src/acceptance/risc-12/AC1-toast.spec.ts',
	'src/acceptance/risc-12/AC2-confirm.spec.ts',
	'src/acceptance/risc-12/AC3-reference-data.spec.ts',
	'src/acceptance/risc-12/AC4-overlays.svelte.spec.ts',
	'src/acceptance/risc-12/adapter-new.ts',
	'src/acceptance/risc-12/adapter.ts',
	'src/acceptance/risc-12/countries.json',
	'src/acceptance/risc-12/fx-latest-usd.json',
	'src/acceptance/risc-12/golden.ts',
	'src/acceptance/risc-12/old.jsonl',
	'src/acceptance/risc-12/scenarios.ts',
	'src/acceptance/risc-24/AC1-loading-timings.svelte.spec.ts',
	'src/acceptance/risc-24/AC2-indicator-follows-requests.svelte.spec.ts',
	'src/acceptance/risc-24/AC3-dashboard-requests.svelte.spec.ts',
	'src/acceptance/risc-24/AC4-cancel-search.svelte.spec.ts',
	'src/acceptance/risc-24/AC5-query-helper.spec.ts',
	'src/acceptance/risc-24/indicator.svelte.ts',
	'src/acceptance/risc-24/modules.ts',
	'src/lib/actions.svelte.spec.ts',
	'src/lib/components/Avatar.svelte.spec.ts',
	'src/lib/components/EmptyState.svelte.spec.ts',
	'src/lib/components/ErrorState.svelte.spec.ts',
	'src/lib/components/Icon.svelte.spec.ts',
	'src/lib/components/Modal.escape.svelte.spec.ts',
	'src/lib/components/Modal.svelte.spec.ts',
	'src/lib/components/PageHeader.svelte.spec.ts',
	'src/lib/components/Pagination.svelte.spec.ts',
	'src/lib/components/RiskScore.svelte.spec.ts',
	'src/lib/components/Skeleton.svelte.spec.ts',
	'src/lib/components/SortHeader.svelte.spec.ts',
	'src/lib/components/StatCard.svelte.spec.ts',
	'src/lib/components/Tabs.svelte.spec.ts',
	'src/lib/components/old-ui.svelte.spec.ts',
	'src/lib/core/mock/mock-api.alerts-cases.spec.ts',
	'src/lib/core/mock/mock-api.auth-dashboard.spec.ts',
	'src/lib/core/mock/mock-api.compliance.spec.ts',
	'src/lib/core/mock/mock-api.customers.spec.ts',
	'src/lib/core/mock/mock-db.service.spec.ts',
	'src/lib/core/mock/seed.spec.ts',
	'src/lib/core/utils/fuzzy-match.spec.ts',
	'src/lib/core/utils/risk-scoring.spec.ts',
	'src/lib/core/utils/rule-engine.spec.ts',
	'src/lib/core/utils/workflow-prng.spec.ts',
	'src/lib/format.edges.spec.ts',
	'src/lib/format.side-by-side.spec.ts',
	'src/lib/format.spec.ts',
	'src/lib/transitions.svelte.spec.ts',
	'src/routes/layout.spec.ts',
	'src/routes/page.svelte.spec.ts',
	'src/test-helpers/ui.ts',
	'src/testing/AC4-environment.spec.ts',
	'src/testing/api-harness.ts',
	'src/testing/tsconfig.json',
	'src/testing/vitest-globals.d.ts',
	'tests/acceptance/AC1-core-files.test.mjs',
	'tests/acceptance/AC1-project.test.mjs',
	'tests/acceptance/AC2-reference-specs.test.mjs',
	'tests/acceptance/AC2-static-build.test.mjs',
	'tests/acceptance/AC3-core-type-check.test.mjs',
	'tests/acceptance/AC3-type-checks.test.mjs',
	'tests/acceptance/AC4-time-zone-locale.test.mjs',
	'tests/acceptance/AC4-unit-config.test.mjs',
	'tests/acceptance/AC5-core-pipeline.test.mjs',
	'tests/acceptance/AC5-e2e-config.test.mjs',
	'tests/acceptance/AC6-pipeline.test.mjs',
	'tests/acceptance/AC7-readme.test.mjs',
	'tests/acceptance/RISC-11-AC1-reference-auth-specs.test.mjs',
	'tests/acceptance/RISC-11-AC6-tests-unchanged.test.mjs',
	'tests/acceptance/RISC-12-AC5-tests-unchanged.test.mjs',
	'tests/acceptance/RISC-14-AC1-global-stylesheet.test.mjs',
	'tests/acceptance/RISC-14-AC1-selectors.test.mjs',
	'tests/acceptance/RISC-24-AC6-tests-unchanged.test.mjs',
	'tests/acceptance/files.mjs',
	'tests/acceptance/fixtures/risc-lab-icon.component.ts',
	'tests/acceptance/fixtures/risc-lab-styles.scss',
	'tests/acceptance/fixtures/risc-lab-ui.components.ts',
	'tests/acceptance/risc8-core.mjs',
	'tests/build/AC2-build-output.test.mjs',
	'tests/build/RISC-11-AC7-component-styles.test.mjs',
];

const RECORDED = {
	'docs/cards/RISC-27-sbs/scenarios.mjs': '518f3ca43a79cc3b4d075ddedffec68838133d85',
	'docs/cards/RISC-27-sbs/golden-ref.json': '5a5666a671fd07d986fb4248debcc7d7fbd5026a',
	'docs/cards/RISC-14-sbs/golden-ref.json': '83fbb1b2957ccb88ec0c000b7fb560bb3f59763f'
};

const CARD_TESTS = [
	'src/lib/components/LineChart.svelte.spec.ts',
	'src/lib/components/BarChart.svelte.spec.ts',
	'src/lib/components/DonutChart.svelte.spec.ts',
	'src/lib/components/BarList.svelte.spec.ts',
	'src/lib/format.status-label.spec.ts',
	'tests/acceptance/RISC-27-AC6-tests-unchanged.test.mjs'
];

function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

test('AC6 the existing tests are unchanged, byte for byte', () => {
	// A shallow checkout has no main history: fetch main's tip, then compare the checked-out commit with it.
	execFileSync('git', ['fetch', '--depth=1', 'origin', 'main'], { cwd: root, stdio: 'pipe' });
	for (const file of EXISTING_TESTS) {
		const changed = execFileSync('git', ['diff', '--name-only', 'FETCH_HEAD', 'HEAD', '--', file], { cwd: root }).toString().trim();
		assert.equal(changed, '', `${file} changed`);
	}
});

test('AC6 the recorded files of the side-by-side are byte-identical to the Plan commit', () => {
	for (const [file, hash] of Object.entries(RECORDED)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} changed`);
	}
});

test('AC6 the card tests are present and every test in them starts with its criterion', () => {
	for (const file of CARD_TESTS) {
		assert.ok(exists(file), `${file} is missing`);
		const names = [...text(file).matchAll(/^\s*(?:it|test)\(\s*['`]([^'`]+)['`]/gm)].map((m) => m[1]);
		assert.ok(names.length > 0, `${file} has tests`);
		for (const name of names) assert.match(name, /^AC[1-7] /, `${file}: "${name}"`);
	}
});
