import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exists, packageJson, text } from './files.mjs';

test('AC5 npm run test:e2e runs Playwright and does not install browsers itself', () => {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	assert.match(script, /^playwright test\b/, `test:e2e is "${script}"`);
	assert.doesNotMatch(script, /playwright install/, 'browser install is a separate step');
});

test('AC5 playwright.config.ts has the reference shape', () => {
	assert.ok(exists('playwright.config.ts'), 'playwright.config.ts exists');
	const config = text('playwright.config.ts');
	assert.match(config, /4317/, 'port 4317');
	assert.match(config, /process\.env\.BASE_URL|process\.env\[['"]BASE_URL['"]\]/, 'BASE_URL when set');
	assert.match(config, /1440/, 'desktop width 1440');
	assert.match(config, /900/, 'desktop height 900');
	assert.match(config, /['"]Pixel 7['"]/, 'mobile Pixel 7');
	assert.match(config, /locale\s*:\s*['"]en-US['"]/, 'locale en-US');
	assert.match(config, /timezoneId\s*:\s*['"]UTC['"]/, 'timezone UTC');
});
