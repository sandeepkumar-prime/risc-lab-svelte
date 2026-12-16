// RISC-11 AC7, second half: the reference's "anyComponentStyle" budget (angular.json: error above
// 4 kB). Each Svelte component's own styles, compiled by the Svelte compiler, stay at or under 4 kB.
// Unminified, so stricter than Angular's measure of minified output. The global stylesheet
// (src/app.css, the old styles.scss) is not a component style, as in Angular. Runs in the pipeline's
// "Build output" step, after npm ci. The first half is e2e/risc-11-budget.spec.ts.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { compile } from 'svelte/compiler';
import { path, root } from '../acceptance/files.mjs';

const BUDGET_BYTES = 4 * 1024; // Angular's "kb" is 1024 bytes

// Every .svelte file under src/ is measured, so this card's pages are once they exist (AC5's e2e
// tests require them). No "pages exist" check here: it would stop the pipeline before the unit
// and e2e steps (docs/cards/RISC-11.md, Test design).

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) walk(full, out);
		else if (name.endsWith('.svelte')) out.push(full);
	}
	return out;
}

test('AC7 no component has more than 4 kB of its own styles', () => {
	const sizes = walk(path('src')).map((file) => {
		const source = readFileSync(file, 'utf8');
		const { css } = compile(source, { filename: file, css: 'external', runes: true });
		return { file: relative(root, file), bytes: Buffer.byteLength(css?.code ?? '', 'utf8') };
	});
	assert.ok(sizes.length > 0, 'components were found');
	const over = sizes.filter((s) => s.bytes > BUDGET_BYTES);
	assert.deepEqual(over, [], `components over ${BUDGET_BYTES} bytes of styles`);
});
