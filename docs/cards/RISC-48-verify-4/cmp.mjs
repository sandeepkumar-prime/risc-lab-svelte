// node cmp.mjs old.json new.json : list every key whose recorded state differs, grouped by section.
import { readFileSync } from 'node:fs';
// Masks (listed in the card file): every ISO timestamp becomes <ts> (the seed is built relative to the run's clock);
// whitespace inside strings is removed (Angular and Svelte templates space text nodes differently).
const clean = (v) =>
	typeof v === 'string'
		? v.replace(/20\d\d-\d\d-\d\dT[\d:.]+Z/g, '<ts>').replace(/\s+/g, '')
		: Array.isArray(v)
			? v.map(clean)
			: v && typeof v === 'object'
				? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]))
				: v;
const [a, b] = process.argv.slice(2).map((f) => clean(JSON.parse(readFileSync(f, 'utf8'))));
let total = 0;
let diff = 0;
function walk(x, y, path, out) {
	if (JSON.stringify(x) === JSON.stringify(y)) return;
	if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !Array.isArray(y)) {
		for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${path}.${k}`, out);
		return;
	}
	if (Array.isArray(x) && Array.isArray(y) && x.length === y.length) {
		x.forEach((v, i) => walk(v, y[i], `${path}[${i}]`, out));
		return;
	}
	out.push(`${path}\n    old: ${JSON.stringify(x)?.slice(0, 400)}\n    new: ${JSON.stringify(y)?.slice(0, 400)}`);
}
console.log('ids equal:', JSON.stringify(a.ids) === JSON.stringify(b.ids), JSON.stringify(a.ids));
for (const sec of ['controls', 'transitions', 'writes']) {
	const keys = new Set([...Object.keys(a[sec] ?? {}), ...Object.keys(b[sec] ?? {})]);
	for (const k of keys) {
		total++;
		const out = [];
		walk(a[sec]?.[k], b[sec]?.[k], '', out);
		if (out.length) {
			diff++;
			console.log(`\n## ${sec}: ${k}\n  ${out.join('\n  ')}`);
		}
	}
}
console.log(`\ncases ${total}, differing ${diff}`);
