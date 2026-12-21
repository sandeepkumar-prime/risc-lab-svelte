// node cmp.mjs <old.json> <new.json> : print the scenarios whose records differ, field by field
import { readFileSync } from 'node:fs';
// Masks (declared in the card file): document ids end in Date.now() % 10000 in the mock, so that suffix is
// replaced; two ISO timestamps less than 15 minutes apart count as equal (each app seeds relative to its own clock).
const norm = (s) => s.replace(/(CS-\d{5}-F\d+-)\d{1,4}/g, '$1<t>');
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(norm(readFileSync(f, 'utf8'))));
const iso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v);
let same = 0, differ = 0;
function walk(x, y, path, out) {
	if (JSON.stringify(x) === JSON.stringify(y)) return;
	if (iso(x) && iso(y) && Math.abs(Date.parse(x) - Date.parse(y)) < 15 * 60 * 1000) return;
	// Angular's own ng-* classes are framework artefacts; class order does not matter.
	if (path.endsWith('.cls') && typeof x === 'string' && typeof y === 'string') {
		const c = (s) => s.split(/\s+/).filter((k) => k && !/^ng-/.test(k)).sort().join(' ');
		if (c(x) === c(y)) return;
	}
	if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) {
		const keys = Array.isArray(x) ? [...Array(Math.max(x.length, y.length)).keys()] : [...new Set([...Object.keys(x), ...Object.keys(y)])];
		for (const k of keys) walk(x[k], y[k], path + '.' + k, out);
		return;
	}
	out.push(`  ${path}\n    old: ${JSON.stringify(x)}\n    new: ${JSON.stringify(y)}`);
}
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
	const out = [];
	walk(a[k], b[k], '', out);
	if (out.length) { differ++; console.log(`## ${k}`); console.log(out.join('\n')); }
	else same++;
}
console.log(`same ${same} differ ${differ}`);
