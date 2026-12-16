// Side-by-side driver for RISC-12, old side: runs the shared scenarios
// (src/acceptance/risc-12/scenarios.ts, in the `work/` worktree beside this folder) against the
// reference's own services and writes one JSON line per scenario: { id, input, output }.
// Run from the scratch layout: node --import sbs/register.mjs sbs/driver.ts <risc-lab clone> <out.jsonl>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runScenarios } from '../work/src/acceptance/risc-12/scenarios';
import { oldAdapter } from './adapter-old';

const FIXTURES = join(process.argv[2] ?? '.', 'e2e', 'fixtures');
const out = process.argv[3] ?? 'old.jsonl';

const recs = await runScenarios(oldAdapter, {
  sections: ['toast', 'confirm', 'ref'],
  countriesFixture: JSON.parse(readFileSync(join(FIXTURES, 'countries.json'), 'utf8')),
  fxFixture: JSON.parse(readFileSync(join(FIXTURES, 'fx-latest-usd.json'), 'utf8')),
  settle: p => p,
});

writeFileSync(out, recs.map(r => JSON.stringify(r)).join('\n') + '\n');
console.log(`${oldAdapter.name}: ${recs.length} scenarios written to ${out}`);
