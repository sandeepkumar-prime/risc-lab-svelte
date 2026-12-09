import assert from 'node:assert/strict';
import { test } from 'node:test';
import { text } from './files.mjs';

test('AC7 README.md lists the commands and the Node version', () => {
	const readme = text('README.md');
	for (const command of [
		'npm ci',
		'npm run build',
		'npm run check',
		'npm run typecheck:e2e',
		'npm run test:unit',
		'npm run test:e2e'
	]) {
		assert.ok(readme.includes(command), `README names "${command}"`);
	}
	assert.match(readme, /Node(\.js)?\s+24/, 'README names Node 24');
});
