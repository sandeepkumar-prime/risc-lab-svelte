// Scratch: derive the expected port of RISC-8 from the reference at cba2465 by
// applying exactly the listed framework edits, write it to expected/, and print
// SHA-256 per file. Usage: node hashes.mjs <reference root> <out root>
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [ref, out] = process.argv.slice(2);
const sha = (s) => createHash('sha256').update(s).digest('hex');

const edits = {
	'mock/mock-db.service.ts': [
		["import { Injectable } from '@angular/core';\n", ''],
		["@Injectable({ providedIn: 'root' })\n", '']
	],
	'mock/mock-api.ts': [
		["import { HttpParams } from '@angular/common/http';\n", ''],
		[/: HttpParams\b/g, ': URLSearchParams']
	]
};
const harnessEdits = [
	["import { HttpParams } from '@angular/common/http';\n", ''],
	[/'\.\.\/app\/core\//g, "'../lib/core/"],
	[
		'new HttpParams({ fromObject: Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])) })',
		'new URLSearchParams(Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])))'
	]
];

function apply(text, list, name) {
	for (const [from, to] of list) {
		const next = text.replace(from, to);
		if (next === text) throw new Error(`edit not applied in ${name}: ${from}`);
		text = next;
	}
	return text;
}

const result = {};
for (const folder of ['models', 'utils', 'mock']) {
	for (const file of readdirSync(join(ref, 'src/app/core', folder)).sort()) {
		const rel = `${folder}/${file}`;
		if (rel === 'mock/fake-backend.interceptor.ts') continue;
		let text = readFileSync(join(ref, 'src/app/core', rel), 'utf8');
		if (edits[rel]) text = apply(text, edits[rel], rel);
		const target = `src/lib/core/${rel}`;
		mkdirSync(dirname(join(out, target)), { recursive: true });
		writeFileSync(join(out, target), text);
		result[target] = sha(text);
	}
}
const harness = apply(readFileSync(join(ref, 'src/testing/api-harness.ts'), 'utf8'), harnessEdits, 'api-harness');
mkdirSync(join(out, 'src/testing'), { recursive: true });
writeFileSync(join(out, 'src/testing/api-harness.ts'), harness);
result['src/testing/api-harness.ts'] = sha(harness);
console.log(JSON.stringify(result, null, '\t'));
