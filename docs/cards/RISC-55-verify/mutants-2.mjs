import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const P = 'src/routes/(app)/dashboard/+page.svelte', R = 'src/routes/(app)/dashboard/dashboard.ts', S = 'src/lib/core/services/dashboard.ts';
const M = [
  ['greeting recomputed when the hour changes, not fixed at open', P, /const title = untrack\(\(\) => (greeting\(.*\))\);/, (_, e) => `let title = $state(untrack(() => ${e})); $effect(() => { const t = setInterval(() => { title = ${e}; }, 20); return () => clearInterval(t); });`],
  ['greeting follows the signed-in user', P, /const title = untrack\(\(\) => (greeting\(.*\))\);/, (_, e) => `const title = $derived(${e});`],
  ['one risk colour', R, /#f97316/, '#f97317'],
  ['overdue tone always red', P, /'violet'/, "'red'"]
];
const run = (args) => { const r = spawnSync('npx', args, { encoding: 'utf8', env: { ...process.env, CI: '1', NO_COLOR: '1' }, timeout: 400000 }); return { code: r.status, out: (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*m/g, '') }; };
const unit = () => { const r = run(['vitest', '--run', 'src/acceptance/risc-55']); const f = [...new Set([...r.out.matchAll(/FAIL .*?(AC\d [^\n]{0,90})$/gm)].map((m) => m[1]))]; return { code: r.code, f, sum: r.out.match(/Tests .*/)?.[0], out: r.out }; };
const base = unit(); console.log('baseline', base.code, base.sum); if (base.code) { console.log(base.out.slice(-2500)); process.exit(1); }
for (const [name, file, re, to] of M) {
  const src = fs.readFileSync(file, 'utf8');
  const hits = (src.match(new RegExp(re.source, 'g')) ?? []).length;
  const m = src.replace(re, to);
  if (m === src) { console.log('NOT APPLIED', name); continue; }
  fs.writeFileSync(file, m);
  let u = unit(), where = 'unit', e = '';
  if (!u.code) { const r = run(['playwright', 'test', '-c', 'playwright.pages.config.ts', '--project=dashboard-desktop', '--project=dashboard-phone']); where = 'unit and e2e'; e = r.code ? 'e2e KILLED ' + (r.out.match(/\d+ failed[\s\S]{0,300}/)?.[0] ?? r.out.slice(-400)) : 'e2e passed ' + r.out.match(/\d+ passed.*/)?.[0]; }
  fs.writeFileSync(file, src);
  console.log(u.code ? 'KILLED' : e.startsWith('e2e K') ? 'KILLED' : 'SURVIVED', `| ${name} | ${hits} match(es) | ${where} | ${u.sum} | ${u.f.slice(0, 2).join(' ; ')} ${e}`);
}
