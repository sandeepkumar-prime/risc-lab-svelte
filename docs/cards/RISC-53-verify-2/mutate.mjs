// node mutate.mjs <file> <search> <replace> [nth]: replace every occurrence (or only the nth, 1-based) and print the count only.
import { readFileSync, writeFileSync } from 'node:fs';
const [file, search, replace, nth] = process.argv.slice(2);
const src = readFileSync(file, 'utf8');
const parts = src.split(search);
const count = parts.length - 1;
if (!count) { console.log('NOT APPLIED: 0 occurrences'); process.exit(2); }
let out;
if (nth) { const i = Number(nth); out = parts.slice(0, i).join(search) + replace + parts.slice(i).join(search); }
else out = parts.join(replace);
writeFileSync(file, out);
console.log(`occurrences ${count}, replaced ${nth ? 1 : count}`);
