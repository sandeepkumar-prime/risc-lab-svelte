// node diff.mjs old.json new.json : per scenario, the paths whose values differ.
import { readFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')));
function walk(x, y, path, out) {
	if (typeof x === "string" && typeof y === "string") { x = x.replace(/\s+/g, ""); y = y.replace(/\s+/g, ""); }
	if (JSON.stringify(x) === JSON.stringify(y)) return;
	if (x && y && typeof x === 'object' && typeof y === 'object') {
		for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${path}.${k}`, out);
	} else out.push(`${path}: ${JSON.stringify(x)?.slice(0, 220)}  ->  ${JSON.stringify(y)?.slice(0, 220)}`);
}
let same = 0, differ = 0, errors = 0;
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
	if (a[k]?.error || b[k]?.error) errors++;
	const out = [];
	walk(a[k], b[k], '', out);
	if (!out.length) { same++; continue; }
	differ++;
	console.log(`## ${k}`);
	for (const l of out.slice(0, 12)) console.log('  ' + l);
	if (out.length > 12) console.log(`  ... ${out.length - 12} more`);
}
console.log(`scenarios ${same + differ}: same ${same}, differ ${differ}, with an error on either side ${errors}`);
