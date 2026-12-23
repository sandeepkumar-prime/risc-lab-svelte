// RISC-61, after Verify's send-back: the highlighted admin tab and the last sign-in and switch look, printed from the
// old and the new build at typed addresses. Run with projects old3 and new3 of playwright.config.ts.
import { expect, test } from './support/fixtures';

// about:blank between addresses forces a full load; there the fixture's own init script may not read localStorage.
test.use({ allowConsoleErrors: true });
const ADDRESSES = ['/admin', '/admin#y', '/admin?x=1', '/admin?x=1#y', '/admin?x', '/admin?', '/admin/', '/admin/?x=1', '/admin/audit', '/admin/audit?x=1', '/admin/system?x=1#y'];

test('tab highlight by address', async ({ page, app }) => {
  await app.login('admin');
  for (const a of ADDRESSES) {
    await page.goto('about:blank');
    await page.goto(a);
    await expect(page.locator('nav[aria-label="Administration sections"] a')).toHaveCount(3);
    await page.waitForTimeout(300);
    const active = await page.locator('.tabs__tab--active').allInnerTexts();
    console.log(`VALUE ${a} -> ${JSON.stringify(active.map((t) => t.trim()))}`);
  }
});

for (const who of ['admin', 'officer'] as const) {
  test(`last sign-in and switch look, ${who}`, async ({ page, app }) => {
    await app.login(who);
    await page.goto('/admin');
    await expect(page.locator('table:not(.matrix) tbody tr')).toHaveCount(8);
    const rows = await page.locator('table:not(.matrix) tbody tr').evaluateAll((rs) =>
      rs.map((r) => {
        const s = r.querySelector('label.switch')!;
        return [r.querySelector('strong')!.textContent, (r as HTMLTableRowElement).cells[3].textContent!.trim(), s.classList.contains('is-disabled'), getComputedStyle(s).opacity];
      })
    );
    for (const r of rows) console.log(`VALUE ${who} ${JSON.stringify(r)}`);
  });
}
