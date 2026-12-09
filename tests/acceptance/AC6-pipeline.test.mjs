import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';

const ci = '.github/workflows/ci.yml';

test('AC6 the pipeline runs on every pull request and on pushes to main', () => {
	assert.ok(exists(ci), `${ci} exists`);
	const workflow = text(ci);
	assert.match(workflow, /^\s*pull_request\s*:?/m, 'on pull_request');
	assert.match(workflow, /push\s*:\s*\n\s+branches\s*:\s*\[?\s*['"]?main['"]?/, 'on push to main');
});

test('AC6 the pipeline uses Node from .nvmrc', () => {
	assert.match(text(ci), /node-version-file\s*:\s*['"]?\.nvmrc['"]?/);
});

test('AC6 the pipeline runs install, check, e2e typecheck, build, unit and e2e in that order', () => {
	const workflow = text(ci);
	const steps = [
		'npm ci',
		'npm run check',
		'npm run typecheck:e2e',
		'npm run build',
		'npm run test:unit',
		'npm run test:e2e'
	];
	let from = 0;
	for (const step of steps) {
		const at = workflow.indexOf(`run: ${step}`, from);
		assert.ok(at >= 0, `"run: ${step}" after the previous step`);
		from = at;
	}
});
