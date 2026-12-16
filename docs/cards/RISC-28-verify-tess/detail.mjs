// Tess: print old and new as compact HTML-like text for one key path, to read a difference.
import { readFileSync } from 'node:fs';
const [, , oldLog, newLog, key, sub] = process.argv;
function parse(file) {
	const txt = readFileSync(file, 'utf8');
	const parts = {};
	for (const m of txt.matchAll(/SBS\|([^|]+)\|(\d+)\|(\d+)\|([A-Za-z0-9+/=]+)/g)) (parts[m[1]] ??= { n: +m[3], c: {} }).c[+m[2]] = m[4];
	const out = {};
	for (const [k, v] of Object.entries(parts)) out[k] = JSON.parse(Buffer.from(Array.from({ length: v.n }, (_, i) => v.c[i]).join(''), 'base64').toString('utf8'));
	return out;
}
const h = (n) => Array.isArray(n) ? n.map(h).join('') : n.x !== undefined ? (n.x === '' ? '' : JSON.stringify(n.x)) : n.t === 'svg' ? '<svg/>' : `<${n.t}${Object.entries(n.a).map(([k, v]) => ` ${k}="${v}"`).join('')}>${h(n.c)}</${n.t}>`;
let o = parse(oldLog)[key], n = parse(newLog)[key];
for (const p of (sub ?? '').split('/').filter(Boolean)) { o = o?.[p]; n = n?.[p]; }
console.log('OLD ' + h(o));
console.log('NEW ' + h(n));
