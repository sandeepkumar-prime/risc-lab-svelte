// Side-by-side record of the reference's 'MMM d, y, HH:mm' date text outside UTC (blind review of 2026-12-15:
// the old date pipe writes the browser's local time, and a UTC-only test cannot tell local from UTC).
// Usage, once per zone, each run adding its zone to golden-local-ref.json:
//   TZ=Pacific/Kiritimati node docs/cards/RISC-28-sbs/characterise-local-ref.mjs <folder holding node_modules/@angular/common 15.2.10>
//   TZ=America/New_York   node docs/cards/RISC-28-sbs/characterise-local-ref.mjs <same folder>
//   TZ=Australia/Adelaide node docs/cards/RISC-28-sbs/characterise-local-ref.mjs <same folder>
// The text comes from Angular 15.2.10's own formatDate (what the old `date` pipe calls), locale en-US, on the
// same instants as golden-ref.json, so no port of it is involved.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DATES } from './scenarios.mjs';

const root = dirname(new URL(import.meta.url).pathname);
const [ngDeps] = process.argv.slice(2);
if (!ngDeps) throw new Error('usage: characterise-local-ref.mjs <folder with @angular/common>');
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (!process.env.TZ || zone !== process.env.TZ || zone === 'UTC') throw new Error('run with TZ set to a zone other than UTC');

const require = createRequire(join(ngDeps, 'package.json'));
const ngVersion = JSON.parse(readFileSync(require.resolve('@angular/common/package.json'), 'utf8')).version;
if (ngVersion !== '15.2.10') throw new Error(`@angular/common ${ngVersion}, the reference locks 15.2.10`);
// @angular/common's partially compiled injectables need the JIT compiler loaded first.
await import(pathToFileURL(require.resolve('@angular/compiler')).href);
const { formatDate } = await import(pathToFileURL(require.resolve('@angular/common')).href);

const file = join(root, 'golden-local-ref.json');
const out = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { angularCommon: ngVersion, locale: 'en-US', zones: {} };
out.zones[zone] = Object.fromEntries(DATES.map((at) => [at, formatDate(at, 'MMM d, y, HH:mm', 'en-US')]));
writeFileSync(file, JSON.stringify(out, null, '\t') + '\n');
console.log(zone, out.zones[zone]);
