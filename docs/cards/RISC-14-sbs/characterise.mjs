// Side-by-side harness for RISC-14's formatting functions.
// Usage: node characterise.mjs ref   -> runs the reference pipes, writes golden-ref.json
//        node characterise.mjs <module.mjs> -> runs the new app's functions (same names), writes golden-new.json, prints differences
//          (only the functions the module exports are run and compared, so a module may port some of the pipes; RISC-19)
// Arguments that JSON cannot hold are written as tokens: 'NaN', 'undefined', '-0' (RISC-19) and { date: <ISO string> }.
// The clock is fixed so time-based pipes are repeatable.
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const NOW = Date.parse('2026-12-09T12:00:00Z');
Date.now = () => NOW;
const root = dirname(new URL(import.meta.url).pathname);
const which = process.argv[2] ?? 'ref';

let fns;
if (which === 'ref') {
  const m = await import(join(root, 'out/shared/pipes/pipes.mjs'));
  const t = (C) => { const p = new C(); return (...a) => p.transform(...a); };
  fns = { relativeTime: t(m.RelativeTimePipe), money: t(m.MoneyPipe), statusLabel: t(m.StatusLabelPipe), initials: t(m.InitialsPipe),
    countryName: t(m.CountryNamePipe), fileSize: t(m.FileSizePipe), flag: t(m.FlagPipe), isPast: t(m.IsPastPipe) };
} else {
  fns = await import(which);
}

const ms = [0, 1, 59_000, 60_000, 61_000, 3_599_999, 3_600_000, 86_399_999, 86_400_000, 29 * 86_400_000, 30 * 86_400_000, 364 * 86_400_000, 365 * 86_400_000, 3 * 365 * 86_400_000];
const inputs = {
  relativeTime: [[null], [undefined], [''], [0], ['not a date'], ...ms.flatMap(d => [[NOW - d], [NOW + d], [new Date(NOW - d).toISOString()], [new Date(NOW + d)]])],
  money: [[null], [undefined], [NaN], [0], [-0], [-250], [0.5], [1.5], [2.5], [999.99], [1234567.89], [1e12], [-1e6],
    ...[1500, 255_200, 3_400_000, 999, 1_000, 999_950, 12.34].flatMap(v => ['USD', 'EUR', 'GBP', 'JPY', 'INR', 'CHF'].flatMap(c => [[v, c], [v, c, true], [-v, c, true]]))],
  statusLabel: [[null], [undefined], [''], ['open'], ['in_review'], ['escalated'], ['closed_false_positive'], ['sar'], ['KYC'], ['pep'], ['edd'], ['ach'], ['ubo'], ['some_snake_case'], ['x'], ['__'],
    ...['new', 'open', 'in_review', 'escalated', 'closed', 'closed_false_positive', 'closed_sar_filed', 'investigating', 'pending_approval', 'draft', 'submitted', 'filed', 'rejected', 'approved',
      'admin', 'analyst', 'investigator', 'compliance_officer', 'auditor', 'structuring', 'velocity', 'high_risk_country', 'large_cash', 'round_amount', 'sanctions_hit', 'pep', 'sar', 'unknown_value']
      .flatMap(v => ['alert', 'case', 'sar', 'role', 'scenario', 'plain'].map(k => [v, k]))],
  initials: [[null], [undefined], [''], ['   '], ['ada'], ['Ada Lovelace'], ['ada  byron   lovelace'], [' Grace Hopper '], ['élodie durand'], ['o\'brien smith'], ['李 小龍']],
  countryName: [[null], [undefined], [''], ['US'], ['GB'], ['IR'], ['KP'], ['ZZ'], ['us'], ['DE'], ['AE'], ['XX']],
  fileSize: [[null], [undefined], [0], [1], [512], [1023], [1024], [1536], [1048575], [1048576], [5_500_000], [1073741824], [5e12], [-5]],
  flag: [[null], [undefined], [''], ['us'], ['GB'], ['ZZ'], ['USA'], ['u']],
  isPast: [[null], [undefined], [''], ['garbage'], [new Date(NOW - 1000).toISOString()], [new Date(NOW + 1000).toISOString()], ['2020-01-01'], ['2099-01-01']],
};

const results = {};
let count = 0;
for (const [name, cases] of Object.entries(inputs)) {
  if (typeof fns[name] !== 'function') continue;
  results[name] = cases.map(args => {
    count++;
    let out;
    try { out = fns[name](...args); } catch (e) { out = `THROWS ${e?.constructor?.name}`; }
    return { args: args.map(a => (a instanceof Date ? { date: a.toISOString() } : Number.isNaN(a) ? 'NaN' : Object.is(a, -0) ? '-0' : a === undefined ? 'undefined' : a)), out };
  });
}
const file = join(root, which === 'ref' ? 'golden-ref.json' : 'golden-new.json');
writeFileSync(file, JSON.stringify(results, null, 1));
console.log(`inputs: ${count}, written ${file}`);
if (which !== 'ref') {
  const ref = JSON.parse(readFileSync(join(root, 'golden-ref.json'), 'utf8'));
  let diffs = 0;
  for (const name of Object.keys(ref)) if (results[name]) ref[name].forEach((r, i) => {
    const n = results[name][i];
    if (JSON.stringify(r.out) !== JSON.stringify(n.out)) { diffs++; if (diffs <= 20) console.log(`DIFF ${name}(${JSON.stringify(r.args)}): ref=${JSON.stringify(r.out)} new=${JSON.stringify(n.out)}`); }
  });
  console.log(`differences: ${diffs}`);
}
