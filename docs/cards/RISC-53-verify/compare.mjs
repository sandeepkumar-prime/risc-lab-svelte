// usage: node compare.mjs <detail.json> : re-compares with named normalisations, each listed in the output,
// to find the difference groups left after the ones already seen.
import { readFileSync } from 'node:fs';
const [file] = process.argv.slice(2);
const results = JSON.parse(readFileSync(file, 'utf8'));
const NORMS = [
	['N1 "More filters" button absent in new (accepted: no More filters until RISC-54)', (s) => s.replace(/ ?More filters( \(\d+\))?/g, '')],
	['N2 space before the middle dot after a country name', (s) => s.replace(/ ?· high-risk/g, ' · high-risk')]
];
const apply = (v) => {
	if (v == null) return v;
	if (typeof v === 'string') return NORMS.reduce((s, [, f]) => f(s), v);
	if (Array.isArray(v)) return v.map(apply);
	if (typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, apply(x)]));
	return v;
};
const fields = ['error', 'path', 'params', 'h1', 'title', 'range', 'header', 'rows', 'pressed', 'selects', 'search', 'main', 'reloadMain', 'reloadRows', 'download', 'errors'];
let same = 0;
const out = [];
for (const r of results) {
	const o = apply(r.old), n = apply(r.new);
	const d = fields.filter((f) => JSON.stringify(o[f] ?? null) !== JSON.stringify(n[f] ?? null));
	if (!d.length) same++;
	else out.push(`${r.name}: ${d.join(', ')}`);
}
console.log('normalisations: ' + NORMS.map((x) => x[0]).join('; '));
console.log(`scenarios ${results.length}, identical after normalisation ${same}, differ ${results.length - same}`);
console.log(out.join('\n'));
