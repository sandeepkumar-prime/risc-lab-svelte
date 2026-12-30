// Groups the sweep by page type and button, and marks which the spec's STATES click. Usage: node analyse.mjs <prefix>
import { readFileSync } from 'node:fs';
const prefix = process.argv[2] ?? 'old';
const spec = readFileSync('/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-72/work/e2e/risc-72-visible-text.spec.ts', 'utf8');
const type = (r) => r.replace(/^\/(alerts|cases|sar|rules)\/(?!new$)[^/?]+$/, '/$1/:id').replace(/^\/customers\/(?!onboard$)[^/?]+$/, '/customers/:id');
const norm = (n) => n.replace(/ \d+$/, ' N');
const covered = new Map();
for (const m of spec.matchAll(/route: '([^']+)', (?:click|tab): '((?:[^'\\]|\\.)*)'/g)) covered.set(`${type(m[1])}|${norm(m[2])}`, m[1]);
const groups = new Map();
for (const role of ['admin', 'officer', 'analyst']) {
  for (const p of JSON.parse(readFileSync(`${prefix}-${role}.json`, 'utf8'))) {
    if (type(p.url) !== type(p.route)) continue; // sent elsewhere (role cannot open it)
    for (const c of p.ctrls) {
      const k = `${type(p.route)}|${norm(c.name)}`;
      if (!groups.has(k)) groups.set(k, { roles: new Set(), statuses: new Map(), disabledOnly: true });
      const g = groups.get(k); g.roles.add(role);
      if (!c.disabled) g.disabledOnly = false;
      if (!c.disabled && !g.statuses.has(p.status)) g.statuses.set(p.status, `${role} ${p.route}`);
    }
  }
}
for (const [k, g] of [...groups].sort()) {
  const cov = covered.get(k);
  console.log([cov ? 'COV' : g.disabledOnly ? 'DIS' : 'NEW', k, [...g.roles].join(','), cov ?? [...g.statuses].map(([s, w]) => `${s}:${w}`).slice(0, 6).join(' ; ')].join('\t'));
}
