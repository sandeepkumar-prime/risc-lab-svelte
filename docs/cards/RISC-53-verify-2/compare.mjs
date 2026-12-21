// node compare.mjs old.json new.json  -> per input, the fields that differ
import { readFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')));
let same = 0, diff = 0, fails = 0;
const groups = {};
for (const k of Object.keys(a)) {
	const o = a[k], n = b[k];
	if (o.fail || n.fail) { fails++; console.log('FAIL', k, '| old:', o.fail ?? 'ok', '| new:', n.fail ?? 'ok'); continue; }
	const d = [];
	for (const phase of ['load', 'after', 'csv']) {
		if (!o[phase] && !n[phase]) continue;
		for (const f of new Set([...Object.keys(o[phase] ?? {}), ...Object.keys(n[phase] ?? {})])) {
			const ov = JSON.stringify(o[phase]?.[f]), nv = JSON.stringify(n[phase]?.[f]);
			if (ov !== nv) d.push([phase + '.' + f, ov, nv]);
		}
	}
	if (JSON.stringify(o.errors) !== JSON.stringify(n.errors)) d.push(['errors', JSON.stringify(o.errors), JSON.stringify(n.errors)]);
	if (!d.length) { same++; continue; }
	diff++;
	for (const [f, ov, nv] of d) {
		(groups[f] ??= []).push(k);
		const cut = (s) => (s && s.length > 400 ? s.slice(0, 400) + '…' : s);
		if (process.env.V) console.log('DIFF', k, f, '\n  old:', cut(ov), '\n  new:', cut(nv));
	}
}
console.log(`inputs ${Object.keys(a).length}, same ${same}, differ ${diff}, failed ${fails}`);
for (const [f, ks] of Object.entries(groups)) console.log(f, ks.length, ks.slice(0, 6).join(' | '));
