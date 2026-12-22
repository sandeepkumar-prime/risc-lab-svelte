import { chromium, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const serve = (dir, port) => http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = path.join(dir, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dir, 'index.html');
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' }[path.extname(f)] ?? 'application/octet-stream';
  r.setHeader('content-type', t); r.end(fs.readFileSync(f));
}).listen(port);
serve('/v/old-dist/riskguard', 5001);
serve(process.env.NEW_DIST ?? '/v/new-dist', 5002);
const SIDES = { old: 'http://localhost:5001', new: 'http://localhost:5002' };
const NOW = Date.parse('2026-12-22T10:00:00Z');
const H = 3600e3;
const browser = await chromium.launch();
const out = [];

// Element tree of <main>: tag, classes sorted, attributes, text. Dropped: comment nodes, framework markers.
const snap = () => {
  const drop = /^(_ng|ng-|svelte-|data-svelte|data-sveltekit)/;
  const walk = (n) => {
    if (n.nodeType === 3) return n.textContent.replace(/\s+/g, ' ');
    if (n.nodeType !== 1) return '';
    const at = [...n.attributes].filter((a) => !drop.test(a.name)).map((a) => {
      let v = a.value;
      if (a.name === 'class') v = v.split(/\s+/).filter((c) => c && !drop.test(c)).sort().join(' ');
      if (a.name === 'style') v = n.style.cssText;
      if (a.name === 'href') { const u = new URL(v, location.origin); v = u.pathname + ' ' + JSON.stringify([...u.searchParams]); }
      return v === '' && a.name === 'class' ? '' : ` ${a.name}="${v}"`;
    }).filter(Boolean).sort().join('');
    return `\n<${n.tagName.toLowerCase()}${at}>` + [...n.childNodes].map(walk).join('') + `</>`;
  };
  const m = document.querySelector('main') ?? document.body;
  return { url: location.pathname + location.search, title: document.title, dom: walk(m), text: m.innerText };
};

async function open(side, c, db) {
  const ctx = await browser.newContext({ ...(c.phone ? devices['Pixel 7'] : { viewport: { width: 1440, height: 900 } }), locale: c.locale ?? 'en-US', timezoneId: c.tz ?? 'UTC' });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push('pageerror'));
  await page.route((u) => !u.href.startsWith('http://localhost'), (r) => r.abort());
  await page.clock.setFixedTime(c.now ?? NOW);
  await page.goto(SIDES[side] + '/robots-none.txt');
  const now = c.now ?? NOW;
  const user = db?.users.find((u) => u.id === (c.user ?? 'U001'));
  await page.evaluate(([db, s, set, theme]) => {
    localStorage.clear();
    if (db) localStorage.setItem('riskguard.mockdb', JSON.stringify(db));
    localStorage.setItem('riskguard.mocksettings', JSON.stringify(set));
    if (s) localStorage.setItem('riskguard.session', JSON.stringify(s));
  }, [db, user && { token: `mock-token.${c.token ?? user.id}.${now}`, user, expiresAt: new Date(now + 8 * H).toISOString() }, { minLatency: 0, maxLatency: 0, failureRate: 0, persist: true, ...c.settings }]);
  page.errs.length = 0;
  await page.goto(SIDES[side] + '/dashboard');
  return { ctx, page };
}
const settle = async (page) => {
  await page.waitForFunction(() => !document.querySelector('.skeleton') && (document.querySelector('main .stat-card, main app-error-state, main [role=alert]') || location.pathname !== '/dashboard'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(150);
};

// A seed both sides share, taken from the old application.
const seedOf = async (side) => {
  const { ctx, page } = await open(side, {}, null);
  await page.goto(SIDES[side] + '/login');
  await page.getByLabel('Work email').fill('priya.sharma@riskguard.demo');
  await page.getByLabel('Password').fill('demo123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
  await settle(page);
  await page.waitForTimeout(800);
  const s = await page.evaluate(() => localStorage.getItem('riskguard.mockdb'));
  await ctx.close();
  return s;
};
const seedOld = await seedOf('old'), seedNew = await seedOf('new');
console.log('seed bytes old/new', seedOld?.length, seedNew?.length, 'equal', seedOld === seedNew);
const base = JSON.parse(seedOld);

const OPEN = ['new', 'in_review', 'open', 'assigned', 'pending_info'];
const iso = (d) => new Date(NOW + d).toISOString();
const cases = [];
const add = (name, o = {}) => cases.push({ name, ...o });
for (const u of base.users) add(`user ${u.id} ${u.role}`, { user: u.id });
for (const t of ['00:00:00', '11:59:59', '12:00:00', '17:59:59', '18:00:00', '23:59:59']) add(`hour ${t}`, { now: Date.parse(`2026-12-22T${t}Z`) });
for (const tz of ['Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Asia/Kathmandu', 'America/St_Johns']) add(`tz ${tz}`, { tz });
add('tz New York, summer-time change', { tz: 'America/New_York', now: Date.parse('2026-11-01T12:00:00Z') });
for (const locale of ['ar-EG', 'fa-IR', 'hi-IN', 'mr-IN', 'de-DE', 'tr-TR', 'ja-JP']) add(`locale ${locale}`, { locale });
add('phone analyst', { phone: true }); add('phone officer', { phone: true, user: 'U007' });
const name = (n) => ({ mut: (d) => { d.users.find((u) => u.id === 'U001').name = n; } });
for (const n of ['Priya', 'Mei Lin Wong', '', ' Priya Sharma', '<b>x</b> y', "O'Neil Ann", 'Zoë\u00a0Q', 'Priya\tSharma']) add(`user name ${JSON.stringify(n)}`, name(n));
add('user with no name', { mut: (d) => { delete d.users.find((u) => u.id === 'U001').name; } });
const openAlert = (d) => { const s = new Set(d.alerts.map((a) => a.status)); return d.alerts.filter((a) => !/^closed|escalated/.test(a.status)); };
for (const p of ['alerts', 'cases', 'customers', 'sars', 'rules', 'audit']) { add(`${p} empty`, { user: 'U007', mut: (d) => { d[p] = []; } }); add(`${p} missing`, { mut: (d) => { delete d[p]; } }); }
add('all empty', { mut: (d) => { for (const p of ['alerts', 'cases', 'customers', 'sars', 'rules', 'audit']) d[p] = []; } });
add('one of each', { mut: (d) => { for (const p of ['alerts', 'cases', 'customers', 'sars', 'rules', 'audit']) d[p] = d[p].slice(0, 1); } });
add('no overdue case', { mut: (d) => d.cases.forEach((c) => { c.dueAt = iso(99 * H); }) });
add('no SLA risk', { mut: (d) => d.alerts.forEach((a) => { a.dueAt = iso(99 * H); }) });
add('every alert closed', { mut: (d) => d.alerts.forEach((a) => { a.status = 'closed_fp'; }) });
[-400 * 24 * H, -25 * H, -H, -60e3, -1000, -1, 0, 1, 1000, 59e3, 60e3, 3599e3, H, 23.99 * H, 24 * H - 1, 24 * H].forEach((x) => add(`due at now${x >= 0 ? '+' : ''}${x} ms`, { mut: (d) => { d.alerts = openAlert(d).slice(0, 2); d.alerts[0].dueAt = iso(x); } }));
for (const v of ['garbage', '', null]) add(`due at ${JSON.stringify(v)}`, { mut: (d) => { d.alerts = openAlert(d).slice(0, 2); d.alerts[0].dueAt = v; } });
for (const p of ['low', 'medium', 'high', 'critical', 'odd_value', '', null]) add(`priority ${p}`, { mut: (d) => { d.alerts.forEach((a) => { a.priority = p; a.dueAt = iso(H); }); } });
for (const f of ['customerName', 'ruleName', 'id']) for (const v of ['<i>a</i> & "q"', 'a/b?c=d#e f', '', null, 'x'.repeat(200)]) add(`alert ${f} ${String(v).slice(0, 14)}`, { mut: (d) => { d.alerts = openAlert(d).slice(0, 2); d.alerts.forEach((a) => { a.dueAt = iso(H); }); d.alerts[0][f] = v; } });
for (const v of [0, 70, 70.5, 71, 100, -1, 1e9, null, '80']) add(`fp rate ${JSON.stringify(v)}`, { user: 'U007', mut: (d) => d.rules.forEach((r) => { r.falsePositiveRate = v; }) });
for (const f of ['id', 'code', 'name']) for (const v of ['<i>a</i>', 'a/b?c d#e', '', null]) add(`rule ${f} ${v}`, { user: 'U008', mut: (d) => { d.rules[0].alertsLast30 = 1e7; d.rules[0][f] = v; } });
for (const v of [0, 1234567, 12.5]) add(`rule alerts ${v}`, { mut: (d) => d.rules.forEach((r) => { r.alertsLast30 = v; }) });
for (const f of ['actor', 'details', 'action', 'entityId', 'at']) for (const v of ['<i>a</i> b', '', null, 'one']) add(`activity ${f} ${v}`, { user: 'U008', mut: (d) => { d.audit[0][f] = v; } });
for (const x of [-400 * 24 * H, -48 * H, -H, -30e3, 0, H]) add(`activity at now${x}`, { mut: (d) => { d.audit[0].at = iso(x); } });
add('customers x3', { mut: (d) => { d.customers = Array.from({ length: 3 }, () => d.customers).flat(); } });
add('no critical customers', { mut: (d) => { d.customers = d.customers.filter((c) => c.riskLevel !== 'critical'); } });
add('no filed SAR', { mut: (d) => d.sars.forEach((s) => { s.status = 'draft'; }) });
add('outage', { settings: { failureRate: 1 } });
add('token of unknown user', { token: 'U999' });
add('deactivated user', { mut: (d) => { d.users.find((u) => u.id === 'U001').active = false; } });
add('stored role changed', { mut: (d) => { d.users.find((u) => u.id === 'U001').role = 'admin'; } });

const only = process.env.ONLY && new RegExp(process.env.ONLY);
let differ = 0, n = 0;
const res = {};
for (const c of cases.filter((c) => !only || only.test(c.name))) {
  const db = structuredClone(base); c.mut?.(db);
  const got = {};
  for (const side of ['old', 'new']) {
    const { ctx, page } = await open(side, c, db);
    await settle(page);
    got[side] = { ...(await page.evaluate(snap)), errors: page.errs.length };
    got[side].png = (await page.screenshot({ fullPage: true, animations: 'disabled' })).toString('base64');
    await ctx.close();
  }
  n++;
  const d = ['url', 'title', 'dom', 'text', 'errors', 'png'].filter((k) => got.old[k] !== got.new[k]);
  if (d.length) differ++;
  res[c.name] = { d, old: got.old, new: got.new };
  console.log(d.length ? 'DIFF' : 'same', c.name, d.join(','), got.old.url, got.old.text.split('\n').length, 'lines');
}
console.log('inputs', n, 'differ', differ);
fs.mkdirSync('/v/out', { recursive: true });
fs.writeFileSync(`/v/out/${process.env.TAG ?? 'sweep'}.json`, JSON.stringify(res));

// Interactions, both sides
if (!only) for (const side of ['old', 'new']) {
  const log = [];
  const rec = (k, v) => log.push([k, v]);
  const st = async (page) => page.evaluate(() => ({ h1: document.querySelector('main h1')?.textContent.trim(), cards: document.querySelectorAll('main .stat-card').length, sk: [document.querySelectorAll('.skeleton--card').length, document.querySelectorAll('.skeleton--panel').length], err: document.querySelector('main app-error-state')?.innerText, url: location.pathname + location.search }));
  { // slow load: skeleton dom, refresh, greeting fixed over noon
    const { ctx, page } = await open(side, { now: Date.parse('2026-12-22T11:59:00Z'), settings: { minLatency: 600, maxLatency: 600 } }, base);
    await page.waitForSelector('.skeleton--card'); rec('loading', (await page.evaluate(snap)).dom);
    await settle(page); rec('loaded', await st(page));
    await page.clock.setFixedTime(Date.parse('2026-12-22T12:30:00Z'));
    await page.getByRole('button', { name: 'Refresh' }).click(); await page.waitForTimeout(50);
    rec('refresh: loading', (await page.evaluate(snap)).dom);
    await settle(page); rec('refresh past noon', await st(page));
    await page.getByRole('link', { name: 'My queue' }).click(); await page.waitForTimeout(300);
    await page.goBack(); await settle(page); rec('left and came back past noon', await st(page));
    await page.getByRole('button', { name: 'Refresh' }).click(); await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Refresh' }).click(); await page.waitForTimeout(450);
    rec('second refresh restarted the wait', await st(page));
    await settle(page); rec('then', await st(page));
    await ctx.close();
  }
  { // outage, retry fails, then recovers in place is impossible from outside: the settings live in memory
    const { ctx, page } = await open(side, { settings: { failureRate: 1, minLatency: 200, maxLatency: 200 } }, base);
    await settle(page); rec('outage', await st(page));
    await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(60);
    rec('retry: loading', await st(page)); await settle(page); rec('retry failed', await st(page));
    await ctx.close();
  }
  { // every link, by click
    const { ctx, page } = await open(side, { user: 'U007' }, base);
    await settle(page);
    const count = await page.locator('main a').count(); rec('links', count);
    for (let i = 0; i < count; i++) { await page.locator('main a').nth(i).click(); await page.waitForTimeout(250); rec(`link ${i}`, await page.evaluate(() => location.pathname + location.search)); await page.goto(SIDES[side] + '/dashboard'); await settle(page); }
    await page.locator('main app-line-chart svg').hover({ position: { x: 200, y: 60 } }); rec('tooltip', await page.locator('.chart__tooltip').innerText().catch(() => 'none'));
    await ctx.close();
  }
  fs.writeFileSync(`/v/out/inter-${side}.json`, JSON.stringify(log, null, 1));
}
if (!only) {
  const [o, w] = ['old', 'new'].map((s) => JSON.parse(fs.readFileSync(`/v/out/inter-${s}.json`)));
  o.forEach(([k, v], i) => console.log(JSON.stringify(v) === JSON.stringify(w[i]?.[1]) ? 'same' : 'DIFF', 'step', k, typeof v === 'string' && v.length > 200 ? '' : JSON.stringify(v), JSON.stringify(v) === JSON.stringify(w[i]?.[1]) ? '' : JSON.stringify(w[i]?.[1])?.slice(0, 300)));
}
await browser.close();
process.exit(0);
