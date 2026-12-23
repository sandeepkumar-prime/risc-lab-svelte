import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const P = 'src/routes/(app)/dashboard/+page.svelte', R = 'src/routes/(app)/dashboard/dashboard.ts', S = 'src/lib/core/services/dashboard.ts';
const M = [
  ['greeting: 12 is still morning', R, /<\s*12/, '<= 12'],
  ['greeting: 18 is still afternoon', R, /<\s*18/, '<= 18'],
  ['greeting: whole name', R, /\[0\]/, '.join(" ")'],
  ['greeting follows the clock instead of fixed at open', P, /(?:const|let) (\w+) = ((?:\w+\.)?\w*[gG]reeting\(.*\));/, (_, n, e) => `let ${n} = $state(${e}); $effect(() => { const t = setInterval(() => { ${n} = ${e}; }, 20); return () => clearInterval(t); });`],
  ['fp rate marked from 70', P, />\s*70/, '>= 70'],
  ['one risk colour', P, /#f97316/, '#f97317'],
  ['hint uses the wrong count', P, /newAlertsToday/, 'openAlerts'],
  ['high-risk link loses critical', P, /high,critical|high%2Ccritical/, 'high'],
  ['officer loses its links', P, /'compliance_officer'/g, "'investigator'"],
  ['overdue tone swapped', P, /'red'\s*:\s*'violet'/, "'violet' : 'red'"],
  ['Overdue/Due swapped', P, /isPast\(/g, '!isPast('],
  ['SLA empty state never shown', P, /!(\w+)\.slaBreaches\.length/, 'false'],
  ['SLA link loses its sort', P, /dueAt(?=['"&])/, 'createdAt'],
  ['case list fed the scenarios', P, /casesByStatus/, 'alertsByScenario'],
  ['service drops the signal', S, /\bsignal\b(?=\s*\})/g, 'signal: undefined'],
  ['time shown for the wrong field: activity entity', P, /\.entityId/, '.action'],
  ['subtitle text', P, /current state/, 'state'],
  ['alert ids not linked', P, /\/alerts\/\{?\$?\{?/, (m) => m.replace('alerts', 'alert')]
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
