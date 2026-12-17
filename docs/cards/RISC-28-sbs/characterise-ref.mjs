// Side-by-side record of the reference's badge, timeline, notes list and 'MMM d, y, HH:mm' date text
// (risc-lab cba2465, src/app/shared/components/ui.components.ts and shared/pipes/pipes.ts).
// Usage, with time zone UTC as the reference's e2e runs:
//   node docs/cards/RISC-28-sbs/build-ref.mjs <risc-lab>
//   TZ=UTC node docs/cards/RISC-28-sbs/characterise-ref.mjs <risc-lab> <folder holding node_modules/@angular/common 15.2.10>
// Writes golden-ref.json: for each input set, what the old template draws, as text. The date text comes from
// Angular's own formatDate (what the old `date` pipe calls), in locale en-US, so no port of it is involved.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BADGE_SETS, DATES, EXTRA_VALUES, KINDS, NOTES, TIMELINES } from './scenarios.mjs';

const root = dirname(new URL(import.meta.url).pathname);
const [reference, ngDeps] = process.argv.slice(2);
if (!reference || !ngDeps) throw new Error('usage: characterise-ref.mjs <risc-lab> <folder with @angular/common>');
if (new Date(0).getTimezoneOffset() !== 0 || Intl.DateTimeFormat().resolvedOptions().timeZone !== 'UTC') throw new Error('run with TZ=UTC');

const require = createRequire(join(ngDeps, 'package.json'));
const ngVersion = JSON.parse(readFileSync(require.resolve('@angular/common/package.json'), 'utf8')).version;
if (ngVersion !== '15.2.10') throw new Error(`@angular/common ${ngVersion}, the reference locks 15.2.10`);
// @angular/common's partially compiled injectables need the JIT compiler loaded first.
await import(pathToFileURL(require.resolve('@angular/compiler')).href);
const { formatDate } = await import(pathToFileURL(require.resolve('@angular/common')).href);
const date = (v) => formatDate(v, 'MMM d, y, HH:mm', 'en-US');

const ui = await import(join(root, 'out/shared/components/ui.components.mjs'));
const p = await import(join(root, 'out/shared/pipes/pipes.mjs'));
const statusLabel = (v, kind) => new p.StatusLabelPipe().transform(v, kind);

// The keys of the old TONES table, read from the old source.
const source = readFileSync(join(reference, 'src/app/shared/components/ui.components.ts'), 'utf8');
const table = source.slice(source.indexOf('const TONES'), source.indexOf('};', source.indexOf('const TONES')));
const toneKeys = [...table.matchAll(/^\s+([a-z_]+): '/gm)].map((m) => m[1]);

function badge(inputs) {
	const b = new ui.BadgeComponent();
	Object.assign(b, inputs);
	// Template: <span class="badge" [ngClass]="'badge--' + tone"><span class="badge__dot" *ngIf="dot"></span>{{ label || (value | statusLabel: kind) }}</span>
	return { tone: b.tone, classes: ['badge', `badge--${b.tone}`], dot: !!b.dot, text: b.label || statusLabel(b.value, b.kind) };
}

const show = (v) => (v === undefined ? 'undefined' : JSON.stringify(v));
const out = { angularCommon: ngVersion, timeZone: 'UTC', locale: 'en-US', toneKeys, badge: {}, badgeSets: {}, dateTime: {}, timeline: {}, notes: {} };

for (const kind of KINDS) {
	out.badge[kind] = {};
	for (const value of [...toneKeys, ...EXTRA_VALUES]) out.badge[kind][show(value)] = badge({ value, kind });
}
for (const [name, inputs] of Object.entries(BADGE_SETS)) out.badgeSets[name] = { inputs, ...badge(inputs) };
for (const at of DATES) out.dateTime[at] = date(at);

for (const [name, events] of Object.entries(TIMELINES)) {
	const t = new ui.TimelineComponent();
	t.events = events;
	out.timeline[name] = {
		events,
		drawn: t.sorted.map((e) => ({ id: e.id, icon: t.icon(e), message: e.message, meta: `${e.actor} · ${date(e.at)}` }))
	};
}

for (const [name, notes] of Object.entries(NOTES)) {
	const n = new ui.NotesComponent();
	n.notes = notes;
	out.notes[name] = {
		notes,
		emptyState: !n.notes.length,
		drawn: n.sorted.map((x) => ({ id: x.id, avatarName: x.authorName, author: x.authorName, date: date(x.createdAt), text: x.text }))
	};
}
out.notesDefaults = (({ busy, readonly, placeholder, draft }) => ({ busy, readonly, placeholder, draft }))(new ui.NotesComponent());

writeFileSync(join(root, 'golden-ref.json'), JSON.stringify(out, null, 1) + '\n');
const badges = KINDS.length * (toneKeys.length + EXTRA_VALUES.length) + Object.keys(BADGE_SETS).length;
console.log(`badge inputs ${badges}, dates ${DATES.length}, timelines ${Object.keys(TIMELINES).length}, notes ${Object.keys(NOTES).length}; written golden-ref.json`);
