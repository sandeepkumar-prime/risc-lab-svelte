import { readFileSync } from 'node:fs';
const spec = readFileSync('/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-72/work/e2e/risc-72-visible-text.spec.ts', 'utf8');
const rec = JSON.parse(readFileSync('/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-72/work/e2e/fixtures/risc-72-visible-text.json', 'utf8')).desktop;
const type = (r) => r.replace(/^\/(alerts|cases|sar|rules)\/(?!new$)[^/?]+$/, '/$1/:id').replace(/^\/customers\/(?!onboard$)[^/?]+$/, '/customers/:id');
const norm = (n) => n.replace(/ \d+$/, ' N');
const ids = Object.keys(rec);
const byPage = new Map();
const add = (page, line) => { if (!byPage.has(page)) byPage.set(page, []); byPage.get(page).push(line); };
for (const l of readFileSync('new-an.tsv', 'utf8').trim().split('\n')) {
  const [kind, key, roles, where] = l.split('\t');
  const [page, name] = key.split('|');
  let state;
  if (kind === 'DIS') state = name === 'Previous page' ? 'disabled on the first page (enabled one: see after Next page)' : 'disabled wherever shown, so not a state (a click does nothing)';
  else {
    const want = ids.filter((id) => { const m = id.match(/^(\w+) (\S+) (?:tab (.+?)|\[(.+?)\])(?: \[|$)/); return m && type(m[2]) === page && norm(m[3] ?? m[4]) === name && !id.slice(m[0].length).length; });
    state = want[0] ?? (name === 'Continue' ? 'admin /customers/onboard next with nothing filled' : 'NONE');
  }
  add(page, `${name}: ${state}${kind === 'NEW' ? ' (added)' : ''}`);
}
// second clicks
for (const id of ids) { const m = id.match(/^admin (\S+) (?:tab (.+?)|\[(.+?)\]) \[(.+)\]$/); if (m) add(type(m[1]), `${m[4]} (after ${m[2] ?? m[3]}): ${id} (added)`); }
for (const [p, ls] of [...byPage].sort()) console.log(`${p}: ` + ls.join('; '));
