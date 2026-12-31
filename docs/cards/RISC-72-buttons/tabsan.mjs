import { readFileSync, existsSync } from 'node:fs';
const prefix = process.argv[2];
const load = new Map();
for (const p of JSON.parse(readFileSync(`${prefix === 'tabs-old' ? 'old' : 'new'}-admin.json`, 'utf8'))) load.set(p.route, new Set(p.ctrls.map((c) => c.name)));
const norm = (n) => n.replace(/ \d+$/, ' N').replace(/^(Remove|Freeze|Unfreeze|Download|Open) .*/, '$1 <item>');
const g = new Map();
for (const k of ['alerts', 'cases', 'customers']) {
  const f = `${prefix}-${k}.json`; if (!existsSync(f)) continue;
  for (const r of JSON.parse(readFileSync(f, 'utf8'))) for (const c of r.ctrls) {
    if (load.get(r.route)?.has(c.name)) continue;
    const key = `/${k}/:id tab ${norm(r.tab)} | ${norm(c.name)}${c.disabled ? ' (disabled)' : ''}`;
    if (!g.has(key)) g.set(key, new Map());
    if (!g.get(key).has(r.status)) g.get(key).set(r.status, r.route);
  }
}
for (const [k, m] of [...g].sort()) console.log(k, '\t', [...m].map(([s, r]) => `${s}:${r}`).slice(0, 5).join(' '));
