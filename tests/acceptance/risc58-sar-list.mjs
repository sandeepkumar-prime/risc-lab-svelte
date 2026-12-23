// RISC-58 helpers for AC1 and AC2: the pages run's two SAR list projects, each with `sarListSpecs` as its own grep
// (as RISC-51's, RISC-53's and RISC-56's). The checks look at this card's own list and projects only (RISC-Q135).
// That the selected tests pass is the pipeline's "E2E tests" step on the card's last commit (docs/cards/RISC-58.md,
// Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, patterns, pick, runsIn } from './risc47-case-detail.mjs';

export const DESKTOP = 'sar-list-desktop';
export const PHONE = 'sar-list-phone';
export const LIST = 'sarListSpecs';

/** The project's block in a config, from its name to the next project; declared exactly once. */
export function block(name, file = PAGES_CONFIG) {
	const config = text(file);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${file}: project ${name} is declared`);
	assert.equal(config.indexOf(`name: '${name}'`, start + 1), -1, `${file}: project ${name} is declared once`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

/** The titles the SAR list projects select. */
export const selected = (titles) => pick(patterns(PAGES_CONFIG, LIST), titles);

export { PAGES_CONFIG, patterns, pick, runsIn };
