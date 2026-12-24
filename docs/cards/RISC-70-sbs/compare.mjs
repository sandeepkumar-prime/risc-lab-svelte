// usage: node compare.mjs : diffs out/old.jsonl against out/new.jsonl, scenario by scenario and field by field.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(import.meta.dirname, 'out');
const load = (p) => new Map(readFileSync(join(dir, `${p}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((o) => [o.name, o]));
const oldR = load('old');
const newR = load('new');
let diffs = 0;
const names = new Set([...oldR.keys(), ...newR.keys()]);
for (const name of names) {
	const a = oldR.get(name) ?? {};
	const b = newR.get(name) ?? {};
	for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
		if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
			diffs++;
			console.log(`DIFF ${name} | ${k} | old: ${JSON.stringify(a[k])} | new: ${JSON.stringify(b[k])}`);
		}
	}
}
console.log(`scenarios: old ${oldR.size}, new ${newR.size}; differing fields: ${diffs}`);
