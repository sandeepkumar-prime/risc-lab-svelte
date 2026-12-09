// RISC-8 AC5: the pipeline passes on the pull request. The result is read from the pull
// request's checks (docs/cards/RISC-8.md); this holds that the pipeline runs on pull
// requests and runs the acceptance checks, the type check and the unit tests (which
// include the reference and reference-utc14 projects).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';

test('AC5 the pipeline runs on pull requests with acceptance checks, check and unit tests', () => {
	const workflow = text('.github/workflows/ci.yml');
	assert.match(workflow, /^\s*pull_request\s*:?/m, 'on pull_request');
	let from = 0;
	for (const step of ['node --test tests/acceptance/*.test.mjs', 'npm run check', 'npm run test:unit']) {
		const at = workflow.indexOf(`run: ${step}`, from);
		assert.ok(at >= 0, `"run: ${step}" after the previous step`);
		from = at;
	}
});
