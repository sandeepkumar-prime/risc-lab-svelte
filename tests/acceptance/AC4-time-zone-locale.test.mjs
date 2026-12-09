// RISC-8 AC4: the same specs also pass with the time zone Pacific/Kiritimati (UTC+14) and
// the locale ar-EG, in the pipeline. The browser test src/testing/AC4-environment.spec.ts
// proves the run really has that zone and locale; the pipeline's "Unit tests" step shows
// the run passing (docs/cards/RISC-8.md).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, text } from './files.mjs';

function project(config, name) {
	const at = config.search(new RegExp(`name\\s*:\\s*['"]${name}['"]`));
	if (at < 0) return null;
	const next = config.slice(at + 1).search(/name\s*:\s*['"]/);
	return next < 0 ? config.slice(at) : config.slice(at, at + 1 + next);
}

test('AC4 a second reference run has time zone Pacific/Kiritimati and locale ar-EG', () => {
	const block = project(text('vite.config.ts'), 'reference-utc14');
	assert.ok(block, 'a project named reference-utc14');
	assert.match(block, /timezoneId\s*:\s*['"]Pacific\/Kiritimati['"]/, 'time zone Pacific/Kiritimati');
	assert.match(block, /locale\s*:\s*['"]ar-EG['"]/, 'locale ar-EG');
	assert.match(block, /['"]src\/lib\/core\/\*\*\/\*\.spec\.ts['"]/, 'the same specs');
	assert.match(block, /['"]src\/testing\/AC4-environment\.spec\.ts['"]/, 'and the environment probe');
	assert.match(block, /globals\s*:\s*true/, 'with globals');
});

test('AC4 the environment probe checks the zone and the locale', () => {
	const file = 'src/testing/AC4-environment.spec.ts';
	assert.ok(exists(file), `${file} exists`);
	const probe = text(file);
	assert.match(probe, /Pacific\/Kiritimati/);
	assert.match(probe, /ar-EG/);
	assert.match(probe, /getTimezoneOffset\(\)/);
});
