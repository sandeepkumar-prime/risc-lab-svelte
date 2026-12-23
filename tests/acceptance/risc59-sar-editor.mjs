// RISC-59 helpers for AC1 and AC2: the pages run's two SAR editor projects, each with `sarEditorSpecs` as its own grep
// (as RISC-58's two SAR list projects), and every other title list of every Playwright config, so a test can show
// that no other run selects this card's titles. That the selected tests pass is the pipeline's "E2E tests" step on
// the card's last commit (docs/cards/RISC-59.md, Test design).
import assert from 'node:assert/strict';
import { text } from './files.mjs';
import { PAGES_CONFIG, patterns, pick, runsIn } from './risc47-case-detail.mjs';
import { block } from './risc58-sar-list.mjs';

// Every Playwright config, and a config's project names: kept here since RISC-58's helper dropped them (RISC-Q135).
const CONFIGS = ['playwright.config.ts', PAGES_CONFIG, 'playwright.onboarding.config.ts', 'playwright.alert-detail.config.ts', 'playwright.profile.config.ts'];

/** The project names of a config, in order. */
function projectNames(file) {
	return [...text(file).matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
}

export const DESKTOP = 'sar-editor-desktop';
export const PHONE = 'sar-editor-phone';
export const LIST = 'sarEditorSpecs';

/** Every `const <name>: RegExp[] = [...]` list of every config but this card's and the main run's deferred list. */
export function otherSelectingLists() {
	const out = [];
	for (const file of CONFIGS) {
		for (const m of text(file).matchAll(/const (\w+): RegExp\[\]/g)) {
			if (m[1] === LIST || m[1] === 'deferredSpecs') continue;
			out.push([`${file} ${m[1]}`, patterns(file, m[1])]);
		}
	}
	assert.ok(out.length >= 9, 'the other lists are found');
	return out;
}

/** The titles the SAR editor projects select. */
export const selected = (titles) => pick(patterns(PAGES_CONFIG, LIST), titles);

export const DRAFTING = [
	'a draft shows the editor, stepper, checklist and narrative counter',
	'submitting an incomplete SAR is refused with guidance',
	'validates the activity date range and narrative length',
	'saves a draft and keeps it after reload',
	'subjects can be added and removed',
	'leaving with unsaved edits asks for confirmation'
].map((t) => `SAR drafting ${t}`);

export const REVIEW = [
	'full lifecycle: investigator submits, officer approves and files',
	'an officer cannot approve a SAR they prepared',
	'returning a SAR requires a reason and re-opens it for the preparer',
	'an approved SAR can be filed straight away and links to its case',
	'an unknown SAR shows an error state'
].map((t) => `SAR four-eyes review and filing ${t}`);

export const REGISTER = [
	'status strip counts every SAR by workflow state',
	'clicking a status filters; clicking again clears',
	'filters by jurisdiction and search',
	'links to cases awaiting a SAR decision'
].map((t) => `SAR register ${t}`);

export const SMOKE_ROW = 'Smoke: every route renders without errors /sar/SAR-00501';
export const PHONE_ROW = 'Mobile layout /sar/SAR-00501 has no horizontal page scroll';

export { CONFIGS, PAGES_CONFIG, block, patterns, pick, projectNames, runsIn };
