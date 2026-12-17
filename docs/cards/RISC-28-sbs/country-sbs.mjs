// Side-by-side for countryName: RISC-14's recorded outputs of the old pipe against
// (a) the new app's closest existing function (referenceData.countryName on main, RISC-12)
// (b) the old pipe's body run over the new app's bundled COUNTRIES list.
// Usage: node country-sbs.mjs <golden-ref.json> <src/lib/core/mock/reference-data.ts>
import { readFileSync } from 'node:fs';

const [golden, countriesTs] = process.argv.slice(2);
const rec = JSON.parse(readFileSync(golden, 'utf8')).countryName;
const src = readFileSync(countriesTs, 'utf8');
const body = src.slice(src.indexOf('= [') + 2, src.indexOf('];') + 1);
const COUNTRIES = Function(`return ${body}`)();

const arg = (a) => (a === 'undefined' ? undefined : a);
const service = (code) => COUNTRIES.find((c) => c.code === code)?.name ?? code; // reference-data.ts line 103
const oldBody = (code) => (!code ? '—' : COUNTRIES.find((c) => c.code === code)?.name ?? code); // pipes.ts line 64

for (const [name, fn] of [['referenceData.countryName (main)', service], ['old pipe body on new list', oldBody]]) {
	const diffs = rec.filter((r) => fn(arg(r.args[0])) !== r.out);
	console.log(`${name}: inputs ${rec.length}, differences ${diffs.length}`);
	for (const d of diffs) console.log(`  ${JSON.stringify(d.args[0])}: old ${JSON.stringify(d.out)}, new ${JSON.stringify(fn(arg(d.args[0])))}`);
}
console.log(`bundled countries: ${COUNTRIES.length}`);
