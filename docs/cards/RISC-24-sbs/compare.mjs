// Compare two records made by characterise-ref.mjs (or the new side's equivalent) on the bar's visible changes.
// Usage: node compare.mjs <golden.json> <other.json>. Prints each scenario that differs and the count; exit 1 if any.
import { readFileSync } from 'node:fs';

const [a, b] = process.argv.slice(2).map(f => JSON.parse(readFileSync(f, 'utf8')).scenarios);
let diffs = 0;
for (const name of Object.keys(a)) {
  const x = JSON.stringify(a[name].visible);
  const y = JSON.stringify(b[name]?.visible);
  if (x !== y) {
    diffs++;
    console.log(`${name}: expected ${x}, got ${y}`);
  }
}
console.log(`differences: ${diffs} of ${Object.keys(a).length}`);
process.exit(diffs ? 1 : 0);
