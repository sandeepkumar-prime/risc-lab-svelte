// Tess RISC-59 side-by-side sweep: drives one build of the app through the SAR editor and writes a JSON record.
import { createRequire } from 'node:module'; import fs from 'node:fs';
const [base, out, tz='UTC', locale='en-US', only=''] = process.argv.slice(2);
const require = createRequire(process.env.PW_FROM + '/package.json');
const { chromium } = require('playwright');
const FIX = process.env.FIXTURES;
const USERS = { investigator:'mei.lin@riskguard.demo', investigator2:'carlos.mendes@riskguard.demo', officer:'sarah.whitfield@riskguard.demo', admin:'arjun.mehta@riskguard.demo', analyst:'priya.sharma@riskguard.demo', inactive:'tom.becker@riskguard.demo' };
const rec = {}; const browser = await chromium.launch();
const iso = s => s;
async function ctx() {
  const c = await browser.newContext({ baseURL: base, timezoneId: tz, locale, viewport: { width: 1280, height: 900 } });
  await c.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: FIX + '/countries.json' }));
  await c.route('https://open.er-api.com/**', r => r.fulfill({ path: FIX + '/fx-latest-usd.json' }));
  const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(String(e.message).slice(0,200)));
  p.on('console', m => { if (m.type()==='error') p.errors.push('console:'+m.text().slice(0,200)); });
  return p;
}
async function login(p, who) {
  await p.goto('/login'); await p.getByLabel('Work email').fill(USERS[who]); await p.getByLabel('Password').fill('demo123');
  await p.getByRole('button', { name: 'Sign in', exact: true }).click();
  await p.waitForURL(/\/dashboard/, { timeout: 15000 }).catch(()=>{});
  // zero latency, no failures, so the sweep is deterministic
  await p.evaluate(() => { const k='riskguard.mocksettings'; const s=JSON.parse(localStorage.getItem(k)||'{}'); localStorage.setItem(k, JSON.stringify({...s, minLatency:0, maxLatency:0, failureRate:0})); });
}
async function settle(p) {
  await p.waitForFunction(() => { const h=document.querySelector('h1'); return (h && /SAR-/.test(h.textContent)) || document.querySelector('.error-state, app-error-state') || !/\/sar\//.test(location.pathname); }, null, { timeout: 15000 }).catch(()=>{});
  await p.waitForTimeout(150);
}
const snap = p => p.evaluate(() => {
  const t = e => (e?.textContent ?? '').replace(/\s+/g,' ').trim();
  const ctl = [...document.querySelectorAll('form input, form select, form textarea')].map(e => {
    const lab = e.closest('label')?.querySelector('.field__label'); return [t(lab), e.tagName, e.type, e.value, e.disabled, e.getAttribute('min'), e.getAttribute('step'), e.getAttribute('rows'), e.tagName==='SELECT' ? [...e.options].map(o=>o.value+'|'+o.text).join(',') : null];
  });
  return {
    url: location.pathname, title: document.title,
    h1: t(document.querySelector('h1')),
    header: t(document.querySelector('.page-header, app-page-header')),
    buttons: [...document.querySelectorAll('main button, main a.btn')].filter(b=>b.offsetParent!==null).map(b => [t(b), b.disabled??null, b.getAttribute('title')||'', b.getAttribute('href')||'', b.getAttribute('aria-label')||'']),
    stepper: [...document.querySelectorAll('.stepper__step')].map(l => [t(l), l.classList.contains('is-done'), l.classList.contains('is-current'), !!l.querySelector('svg')]),
    banners: [...document.querySelectorAll('.banner')].map(b => [b.className, t(b)]),
    controls: ctl,
    chips: [...document.querySelectorAll('.chip-toggle')].map(c => [t(c), c.classList.contains('is-active'), c.disabled]),
    counter: [t(document.querySelector('.counter')), document.querySelector('.counter')?.className ?? null],
    errors: [...document.querySelectorAll('.field__error')].map(t),
    checklist: [...document.querySelectorAll('.checklist li')].map(l => [t(l), l.classList.contains('is-ok')]),
    guide: [...document.querySelectorAll('.guide-list li')].map(t),
    record: t(document.querySelector('.dl')),
    errorState: t(document.querySelector('.error-state, app-error-state')),
    skeleton: !!document.querySelector('.skeleton, app-skeleton'),
    toasts: [...document.querySelectorAll('.toasts .toast, .toast')].map(t),
    dialog: t(document.querySelector('[role=alertdialog], .modal')),
  };
});
const db = p => p.evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb')||'null'));
const sarsOf = d => { const x = d && (d.sars || d.state?.sars || Object.values(d).find(v => Array.isArray(v) && v[0]?.id?.startsWith?.('SAR-'))); return x; };

// 1. every SAR as every persona (read state)
{
  const p0 = await ctx(); await login(p0, 'admin'); const ids = Array.from({length:29},(_,i)=>'SAR-'+String(501+i).padStart(5,'0')); rec.ids = ids; rec.dbAfterLogin = !!(await db(p0)); await p0.context().close();
  for (const who of ['investigator','investigator2','officer','admin','analyst']) {
    if (only && only!=='views') break;
    const p = await ctx(); await login(p, who);
    for (const id of [...ids, 'SAR-99999', 'sar-00501']) { await p.goto('/sar/'+id); await settle(p); rec[`view ${who} ${id}`] = await snap(p); }
    rec[`errors views ${who}`] = p.errors; await p.context().close();
  }
}
async function draft(who='investigator', id='SAR-00501') { const p = await ctx(); await login(p, who); await p.goto('/sar/'+id); await settle(p); return p; }
const ta = p => p.locator('textarea'); const fld = (p, label) => p.locator('label.field', { hasText: label }).locator('input, select').first();
if (!only || only==='forms' || only==='typ') {
if (only!=='typ') {
// 2. narrative boundaries
const p = await draft();
for (const [k, v] of Object.entries({ n0:'', n1:'x', n199:'a'.repeat(199), n200:'a'.repeat(200), n201:'a'.repeat(201), pad199:'  '+'a'.repeat(199)+'  ', spaces200:' '.repeat(200), n7999:'b'.repeat(7999), n8000:'b'.repeat(8000), n8001:'b'.repeat(8001), nl:'line\n'.repeat(50) })) {
  await ta(p).fill(v); await ta(p).blur(); rec[`narr ${k}`] = await snap(p);
}
await p.getByRole('button', { name: 'Submit for review' }).click(); await p.waitForTimeout(300); rec['narr submit-after-8001'] = await snap(p);
rec['errors narr'] = p.errors; await p.context().close();
// 3. amount
for (const v of ['', '0', '0.001', '0.005', '0.01', '0.011', '-1', '1e3', '999999999999', '12.345']) {
  const q = await draft(); await fld(q, 'Total suspicious amount').fill(v); await fld(q, 'Total suspicious amount').blur(); rec[`amount ${v}`] = await snap(q);
  await q.getByRole('button', { name: 'Save draft' }).click().catch(()=>{}); await q.waitForTimeout(300);
  rec[`amount ${v} saved`] = (sarsOf(await db(q))||[]).find(s=>s.id==='SAR-00501'); await q.context().close();
}
// 4. dates
for (const [s, e] of [['2025-01-05','2025-01-05'], ['2025-01-06','2025-01-05'], ['','2025-01-05'], ['2025-01-05',''], ['2024-02-29','2024-03-01'], ['2025-12-31','2026-01-01'], ['0099-01-01','2025-01-01']]) {
  const q = await draft(); await fld(q, 'Activity start').fill(s); await fld(q, 'Activity end').fill(e); await fld(q, 'Activity end').blur();
  rec[`dates ${s}..${e}`] = await snap(q);
  await q.getByRole('button', { name: 'Save draft' }).click().catch(()=>{}); await q.waitForTimeout(300);
  rec[`dates ${s}..${e} saved`] = { snap: await snap(q), sar: (sarsOf(await db(q))||[]).find(x=>x.id==='SAR-00501'), errors: q.errors }; await q.context().close();
}
// 5. subjects
{
  const q = await draft(); const name = () => q.locator('.subject-row').first().locator('input').first();
  for (const v of ['', ' ', 'a', ' a', 'ab', '  ']) { await name().fill(v); await name().blur(); rec[`subject name '${v}'`] = await snap(q); }
  await q.getByRole('button', { name: /Add subject/ }).click(); rec['subject added'] = await snap(q);
  await q.getByRole('button', { name: 'Submit for review' }).click(); await q.waitForTimeout(300); rec['subject added submit'] = await snap(q);
  await q.getByRole('button', { name: 'Remove subject' }).last().click(); rec['subject removed'] = await snap(q);
  await q.getByRole('button', { name: 'Remove subject' }).last().click().catch(()=>{}); rec['subject removed2'] = await snap(q);
  await q.context().close();
}
}
// 6. typologies
{
  const q = await draft(); const on = await q.locator('.chip-toggle.is-active').allTextContents();
  for (const t of on) await q.locator('.chip-toggle', { hasText: t.trim() }).first().click();
  rec['typ none'] = await snap(q);
  const all = await q.locator('.chip-toggle').allTextContents();
  await q.locator('.chip-toggle').nth(all.length-1).click(); await q.locator('.chip-toggle').nth(0).click(); await q.locator('.chip-toggle').nth(0).click(); await q.locator('.chip-toggle').nth(2).click();
  rec['typ order'] = await snap(q);
  await q.getByRole('button', { name: 'Save draft' }).click(); await q.waitForTimeout(1500); rec['typ saved'] = (sarsOf(await db(q))||[]).find(x=>x.id==='SAR-00501')?.typologies;
  await q.context().close();
}
if (only!=='typ') {
// 7. full lifecycle with field edits
{
  const q = await draft(); await fld(q, 'Total suspicious amount').fill('1234.5'); await fld(q, 'Activity start').fill('2025-03-01'); await fld(q, 'Activity end').fill('2025-03-31');
  await fld(q, 'Jurisdiction').selectOption({ index: 2 }).catch(()=>{});
  const s = q.locator('.subject-row').first(); await s.locator('input').nth(1).fill('ID-42'); await s.locator('select').selectOption('Signatory');
  rec['life edited'] = await snap(q);
  await q.getByRole('button', { name: 'Submit for review' }).click(); await q.waitForTimeout(600); rec['life submitted'] = await snap(q);
  rec['life submitted sar'] = (sarsOf(await db(q))||[]).find(x=>x.id==='SAR-00501');
  const dbdump = await db(q); await q.context().close();
  // officer approves (as a fresh context carrying the db)
  const o = await ctx(); await login(o, 'officer'); await o.evaluate(d => localStorage.setItem('riskguard.mockdb', JSON.stringify(d)), dbdump); await o.goto('/sar/SAR-00501'); await settle(o);
  rec['life officer view'] = await snap(o);
  await o.getByRole('button', { name: 'Approve' }).click(); await o.waitForTimeout(300); rec['life approve dialog'] = await snap(o);
  await o.getByRole('button', { name: 'Cancel' }).click().catch(()=>{}); await o.waitForTimeout(300); rec['life approve cancelled'] = await snap(o);
  await o.getByRole('button', { name: 'Approve' }).click(); await o.waitForTimeout(300);
  await o.locator('[role=alertdialog] textarea').fill('looks fine').catch(()=>{});
  await o.locator('[role=alertdialog]').getByRole('button', { name: 'Approve' }).click(); await o.waitForTimeout(600);
  rec['life approved'] = await snap(o); rec['life approved sar'] = (sarsOf(await db(o))||[]).find(x=>x.id==='SAR-00501');
  await o.getByRole('button', { name: 'Return to preparer' }).click(); await o.waitForTimeout(300); rec['life return dialog'] = await snap(o);
  await o.locator('[role=alertdialog]').getByRole('button', { name: 'Return SAR' }).click().catch(()=>{}); await o.waitForTimeout(300); rec['life return empty'] = await snap(o);
  await o.getByRole('button', { name: 'Cancel' }).click().catch(()=>{}); await o.waitForTimeout(300);
  await o.getByRole('button', { name: /File with regulator/ }).click(); await o.waitForTimeout(300); rec['life file dialog'] = await snap(o);
  await o.locator('[role=alertdialog]').getByRole('button', { name: 'File SAR' }).click(); await o.waitForTimeout(600);
  rec['life filed'] = await snap(o); rec['life filed sar'] = (sarsOf(await db(o))||[]).find(x=>x.id==='SAR-00501');
  rec['errors life'] = [q.errors, o.errors]; await o.context().close();
}
// 8. return path and preparer re-edit on an in-review SAR
{
  const o = await ctx(); await login(o, 'officer'); const ids = (rec.ids||[]).filter(id => /In review/.test(rec[`view officer ${id}`]?.h1||'')).map(id=>[id]); rec['inreview ids'] = ids;
  for (const [id] of ids) {
    await o.goto('/sar/'+id); await settle(o); rec[`inreview ${id} officer`] = await snap(o);
    await o.getByRole('button', { name: 'Return to preparer' }).click(); await o.waitForTimeout(200);
    await o.locator('[role=alertdialog] textarea').fill('Add the wire details'); await o.locator('[role=alertdialog]').getByRole('button', { name: 'Return SAR' }).click(); await o.waitForTimeout(500);
    rec[`inreview ${id} returned`] = await snap(o); rec[`inreview ${id} returned sar`] = (sarsOf(await db(o))||[]).find(x=>x.id===id);
  }
  await o.context().close();
}
// 9. unsaved changes guard
{
  const q = await draft(); await fld(q, 'Total suspicious amount').fill('5');
  q.once('dialog', d => { rec['leave native dialog'] = d.message(); d.dismiss(); });
  await q.getByRole('link', { name: 'SAR filings' }).first().click().catch(()=>{}); await q.waitForTimeout(400); rec['leave asked'] = await snap(q);
  await q.getByRole('button', { name: /Stay|Cancel|Keep editing/ }).first().click().catch(()=>{}); await q.waitForTimeout(300); rec['leave stayed'] = await snap(q);
  await q.getByRole('button', { name: 'Save draft' }).click(); await q.waitForTimeout(400);
  await q.getByRole('link', { name: 'SAR filings' }).first().click().catch(()=>{}); await q.waitForTimeout(400); rec['leave after save'] = await snap(q);
  await q.context().close();
}
}
}
rec._errors_note = 'page errors per scenario recorded under errors *';
fs.writeFileSync(out, JSON.stringify(rec, null, 1)); await browser.close(); console.log('wrote', out, Object.keys(rec).length);
