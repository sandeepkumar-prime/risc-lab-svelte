// Side-by-side sweep of the case detail page: node sweep.cjs <baseURL> <out.json> [viewport: desktop|phone]
const { chromium, devices } = require('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-47/verifier-1/pr/node_modules/playwright');
const fs = require('fs');
const [base, out, vp = 'desktop'] = process.argv.slice(2);
const PERSONAS = {
  analyst: 'priya.sharma@riskguard.demo',
  investigator: 'mei.lin@riskguard.demo',
  officer: 'sarah.whitfield@riskguard.demo',
  admin: 'arjun.mehta@riskguard.demo'
};
const ids = [];
for (let i = 1; i <= 60; i++) ids.push('CS-' + String(2000 + i).padStart(5, '0'));
ids.push('CS-99999', 'cs-02051', 'CS-2051');

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

async function snap(page) {
  return page.evaluate(() => {
    const n = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
    const root = document.querySelector('main') ?? document.body;
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const name = (el) => n(el.getAttribute('aria-label') || el.textContent);
    return {
      title: document.title,
      h1: [...document.querySelectorAll('h1')].filter(vis).map((e) => n(e.textContent)),
      headings: [...root.querySelectorAll('h2,h3,h4')].filter(vis).map((e) => n(e.textContent)),
      tabs: [...root.querySelectorAll('[role=tab]')].filter(vis).map((e) => ({ name: name(e), selected: e.getAttribute('aria-selected') })),
      buttons: [...root.querySelectorAll('button')].filter(vis).map((e) => ({ name: name(e), disabled: e.disabled, title: e.getAttribute('title') })),
      links: [...root.querySelectorAll('a')].filter(vis).map((e) => ({ name: name(e), href: e.getAttribute('href') })),
      selects: [...root.querySelectorAll('select')].filter(vis).map((e) => ({ label: e.labels?.[0] ? n(e.labels[0].textContent) : e.getAttribute('aria-label'), value: e.value, disabled: e.disabled, options: [...e.options].map((o) => n(o.textContent)) })),
      text: n(root.innerText),
      hscroll: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  });
}

(async () => {
  const browser = await chromium.launch();
  const result = {};
  for (const [persona, email] of Object.entries(PERSONAS)) {
    const ctxOpts = vp === 'phone' ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } };
    const ctx = await browser.newContext({ ...ctxOpts, locale: 'en-US', timezoneId: 'UTC' });
    await ctx.route(/cdn\.jsdelivr\.net|open\.er-api\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      if (!localStorage.getItem('riskguard.mocksettings'))
        localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: false }));
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/login');
    await page.getByLabel('Work email').fill(email);
    await page.getByLabel('Password').fill('demo123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(/\/dashboard/);
    for (const id of ids) {
      errors.length = 0;
      await page.goto(base + '/cases/' + id);
      try {
        await page.waitForFunction(() => /Could not load case/.test(document.body.innerText) || [...document.querySelectorAll('[role=tab]')].length > 0, null, { timeout: 8000 });
      } catch {}
      await page.waitForTimeout(250);
      const entry = { page: await snap(page), panels: {} };
      const tabs = page.getByRole('tab');
      const count = await tabs.count();
      for (let i = 0; i < count; i++) {
        const t = tabs.nth(i);
        const label = norm(await t.textContent());
        await t.click();
        await page.waitForTimeout(150);
        entry.panels[label] = await snap(page);
      }
      entry.errors = [...errors];
      result[persona + ' ' + id] = entry;
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(out, JSON.stringify(result, null, 1));
  console.log('cases', Object.keys(result).length);
})();
