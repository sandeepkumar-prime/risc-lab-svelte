// RISC-29 AC4, the old side: what the old app's `date` pipe shows for every date in the seeded data, in each
// of the 11 patterns the old templates use, in two time zones. The text comes from Angular's own formatDate
// (what the old DatePipe calls), locale en-US; the old app sets no LOCALE_ID and no DATE_PIPE_DEFAULT_OPTIONS,
// so the pipe uses the browser's time zone. The inputs are the reference's own seed (risc-lab cba2465,
// src/app/core/mock/seed.ts) built at a fixed clock, transpiled with Angular's models stubbed out.
// Usage, from the repository root after npm ci:
//   node docs/cards/RISC-29-sbs/characterise-dates.mjs <risc-lab working copy> <folder holding node_modules/@angular/common 15.2.10>
// Writes docs/cards/RISC-29-sbs/golden-dates.json. Reads the reference read-only; scratch goes to out/ (git-ignored).
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const NOW = Date.parse('2026-12-14T09:30:00.000Z');
export const PATTERNS = [
	'medium',
	'y',
	'HH:mm',
	'MMM y',
	'MMM d',
	'MMM d, y',
	'MMM d, HH:mm',
	'MMM d, y HH:mm',
	'MMM d, y, HH:mm',
	'MMM d, y, h:mm a',
	'EEEE, MMM d, y, HH:mm'
];
export const ZONES = ['UTC', 'Asia/Kolkata'];
/** Date#getTimezoneOffset() in each zone (Kolkata has no daylight saving), to prove the zone took effect. */
export const ZONE_OFFSET = { UTC: 0, 'Asia/Kolkata': -330 };
/** A date the seed holds: a full ISO timestamp or a calendar date. */
export const DATE_TEXT = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

/** Every distinct date text in the seed, in first-seen order of a depth-first walk. */
export function seededDates(state) {
	const seen = new Set();
	const walk = (v) => {
		if (typeof v === 'string') {
			if (DATE_TEXT.test(v)) seen.add(v);
		} else if (Array.isArray(v)) v.forEach(walk);
		else if (v && typeof v === 'object') Object.values(v).forEach(walk);
	};
	walk(state);
	return [...seen];
}

async function main() {
	const root = dirname(new URL(import.meta.url).pathname);
	const [reference, ngDeps] = process.argv.slice(2);
	if (!reference || !ngDeps) throw new Error('usage: characterise-dates.mjs <risc-lab> <folder with @angular/common>');

	// The reference's seed and the helpers it calls, as plain ES modules.
	const files = ['core/mock/seed.ts', 'core/mock/reference-data.ts', 'core/utils/rule-engine.ts', 'core/utils/risk-scoring.ts', 'core/utils/fuzzy-match.ts', 'core/utils/prng.ts'];
	const hashes = {};
	for (const f of files) {
		const original = readFileSync(join(reference, 'src/app', f), 'utf8');
		hashes[f] = createHash('sha256').update(original).digest('hex');
		let src = original.replace(/^import \{[^}]*\} from '\.\.\/models';$/m, '');
		src = src.replace(/from '(\.\.?\/[^']+)'/g, "from '$1.mjs'");
		const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
		const dest = join(root, 'out', f.replace(/\.ts$/, '.mjs'));
		mkdirSync(dirname(dest), { recursive: true });
		writeFileSync(dest, out.outputText);
	}
	const { buildSeed } = await import(pathToFileURL(join(root, 'out/core/mock/seed.mjs')).href);
	const inputs = seededDates(buildSeed(NOW));

	const require = createRequire(join(ngDeps, 'package.json'));
	const ngVersion = JSON.parse(readFileSync(require.resolve('@angular/common/package.json'), 'utf8')).version;
	if (ngVersion !== '15.2.10') throw new Error(`@angular/common ${ngVersion}, the reference locks 15.2.10`);
	await import(pathToFileURL(require.resolve('@angular/compiler')).href);
	const { formatDate } = await import(pathToFileURL(require.resolve('@angular/common')).href);

	const zones = {};
	for (const zone of ZONES) {
		process.env.TZ = zone;
		const offset = new Date(NOW).getTimezoneOffset();
		if (offset !== ZONE_OFFSET[zone]) throw new Error(`offset is ${offset}, wanted ${ZONE_OFFSET[zone]} for ${zone}`);
		zones[zone] = {};
		for (const pattern of PATTERNS) zones[zone][pattern] = inputs.map((v) => formatDate(v, pattern, 'en-US'));
	}

	const golden = { reference: 'risc-lab cba2465', angular: ngVersion, now: new Date(NOW).toISOString(), sources: hashes, inputs, zones };
	// One line per pattern and zone, so a diff shows which ones changed.
	const lines = [
		'{',
		`"reference": ${JSON.stringify(golden.reference)}, "angular": ${JSON.stringify(golden.angular)}, "now": ${JSON.stringify(golden.now)},`,
		`"sources": ${JSON.stringify(golden.sources)},`,
		`"inputs": ${JSON.stringify(inputs)},`,
		'"zones": {',
		ZONES.map((z) => `${JSON.stringify(z)}: {\n` + PATTERNS.map((p) => `${JSON.stringify(p)}: ${JSON.stringify(zones[z][p])}`).join(',\n') + '\n}').join(',\n'),
		'}',
		'}'
	];
	writeFileSync(join(root, 'golden-dates.json'), lines.join('\n') + '\n');
	JSON.parse(readFileSync(join(root, 'golden-dates.json'), 'utf8'));
	console.log('inputs', inputs.length, 'patterns', PATTERNS.length, 'zones', ZONES.length);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
