// Tess, RISC-48 Verify: old (reference Angular) against new (card head) on the case detail page's actions.
// Usage: node sbs.mjs <baseURL> <out.json> [tz] [locale]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/head/package.json');
const { chromium } = require('playwright');

const [base, out, tz = 'UTC', locale = 'en-US'] = process.argv.slice(2);
const PW = 'demo123';
const EMAIL = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};
const browser = await chromium.launch();
const results = {};

async function ctx(latency = 0) {
	const c = await browser.newContext({ baseURL: base, timezoneId: tz, locale, viewport: { width: 1440, height: 900 } });
	await c.route(/cdn\.jsdelivr|open\.er-api/, (r) => r.abort());
	await c.addInitScript((l) => {
		if (!localStorage.getItem('riskguard.mocksettings'))
			localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: l, maxLatency: l, failureRate: 0, persist: true }));
	}, latency);
	const page = await c.newPage();
	page.errors = [];
	page.on('pageerror', (e) => page.errors.push(e.message));
	return { c, page };
}

async function login(page, who) {
	await page.goto('/login');
	await page.getByLabel('Work email').fill(EMAIL[who]);
	await page.getByLabel('Password').fill(PW);
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.waitForURL(/\/dashboard/);
}

async function openCase(page, id) {
	await page.goto(`/cases/${id}`);
	await page.getByRole('heading', { level: 1, name: id }).waitFor({ timeout: 10000 });
	await page.waitForTimeout(150);
}

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

async function controls(page) {
	return page.evaluate(() => {
		const n = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
		const main = document.querySelector('main') ?? document.body;
		const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) || e.type === 'file';
		const out = [];
		for (const e of main.querySelectorAll('button, select, textarea, input, a.btn')) {
			if (!vis(e)) continue;
			if (e.closest('nav')) continue;
			out.push({
				tag: e.tagName.toLowerCase(),
				type: e.getAttribute('type') ?? undefined,
				name: n(e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || ''),
				disabled: e.disabled ?? undefined,
				readonly: e.readOnly || undefined,
				title: e.getAttribute('title') ?? undefined,
				value: e.tagName === 'SELECT' ? e.value : undefined,
				multiple: e.multiple || undefined,
				accept: e.getAttribute('accept') ?? undefined
			});
		}
		return out;
	});
}

async function dbCase(page, id) {
	await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
	await page.waitForTimeout(400);
	await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
	return page.evaluate((id) => {
		const db = JSON.parse(localStorage.getItem('riskguard.mockdb') ?? 'null');
		if (!db) return null;
		const c = db.cases.find((x) => x.id === id);
		return { case: c, audit: db.audit.slice(0, 3), sars: db.sars.length, lastSar: db.sars.reduce((a, b) => (a.id > b.id ? a : b)) };
	}, id);
}

const mask = (v) =>
	JSON.parse(
		JSON.stringify(v ?? null).replace(/"(20\d\d-\d\d-\d\dT[\d:.]+Z)"/g, (m, iso) =>
			Math.abs(Date.parse(iso) - Date.now()) < 3600e3 ? '"<now>"' : m
		)
	);

async function toasts(page) {
	await page.waitForTimeout(200);
	return page.evaluate(() =>
		[...document.querySelectorAll('.toasts > *, .toasts [role]')].map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean)
	);
}

async function dialogState(page) {
	const d = page.getByRole('alertdialog');
	if (!(await d.count())) return null;
	return d.evaluate((el) => {
		const n = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
		const ta = el.querySelector('textarea');
		const lab = ta ? (ta.labels?.[0]?.textContent ?? ta.getAttribute('aria-label')) : null;
		return {
			name: n(el.getAttribute('aria-label') || document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent),
			text: n(el.textContent),
			label: n(lab),
			required: ta?.required,
			focused: document.activeElement === ta,
			buttons: [...el.querySelectorAll('button')].map((b) => ({ name: n(b.textContent), disabled: b.disabled, danger: /danger/.test(b.className) }))
		};
	});
}

function caseIds(db) {
	const by = {};
	for (const c of db.cases) {
		const k = `${c.status}|${c.sarId ? 'sar' : 'nosar'}|${c.assigneeId ? 'a' : 'q'}`;
		(by[k] ??= c.id);
	}
	return by;
}

// 1. Which cases exist (read from the seed after a sign-in).
{
	const { c, page } = await ctx();
	await login(page, 'officer');
	const db = await page.evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb') ?? 'null'));
	let seedDb = db;
	if (!seedDb) {
		await openCase(page, 'CS-02051');
		await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
		seedDb = await page.evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb') ?? 'null'));
	}
	results.ids = seedDb ? caseIds(seedDb) : null;
	await c.close();
}
const IDS = results.ids;

// 2. Controls per role and case kind, on overview, notes and evidence tabs.
results.controls = {};
for (const who of ['analyst', 'investigator', 'officer', 'admin']) {
	const { c, page } = await ctx();
	await login(page, who);
	for (const [kind, id] of Object.entries(IDS)) {
		await openCase(page, id);
		const r = { overview: await controls(page) };
		for (const tab of ['Notes', 'Evidence']) {
			await page.getByRole('tab', { name: new RegExp(tab) }).click();
			await page.waitForTimeout(100);
			r[tab] = await controls(page);
		}
		results.controls[`${who} ${kind} ${id}`] = r;
	}
	results.controls[`${who} errors`] = page.errors;
	await c.close();
}

// 3. Every transition from every status, by every role that has it enabled: dialog, empty/space comment, confirm.
results.transitions = {};
const LABELS = ['Start investigation', 'Close (no action)', 'Submit for QA review', 'Return to investigator', 'Escalate for SAR', 'Approve closure', 'Mark SAR filed', 'Close without SAR', 'Close case', 'Reopen case'];
for (const who of ['analyst', 'investigator', 'officer']) {
	for (const [kind, id] of Object.entries(IDS)) {
		if (!kind.endsWith('|a')) continue;
		for (const label of LABELS) {
			for (const mode of ['confirm', 'cancel', 'blank']) {
				if (mode !== 'confirm' && label !== 'Close (no action)' && label !== 'Escalate for SAR' && label !== 'Reopen case' && label !== 'Mark SAR filed') continue;
				const { c, page } = await ctx();
				await login(page, who);
				await openCase(page, id);
				const btn = page.getByRole('button', { name: label, exact: true });
				if (!(await btn.count()) || (await btn.first().isDisabled())) {
					await c.close();
					continue;
				}
				const key = `${who} ${kind} ${id} ${label} ${mode}`;
				const r = {};
				await btn.first().click();
				await page.getByRole('alertdialog').waitFor();
				r.dialog = await dialogState(page);
				const dlg = page.getByRole('alertdialog');
				const ta = dlg.locator('textarea');
				if (await ta.count()) {
					await ta.fill('   ');
					r.spaces = await dialogState(page);
					await ta.fill(mode === 'blank' ? '' : `Comment by ${who}`);
				}
				if (mode === 'cancel') await dlg.getByRole('button', { name: 'Cancel' }).click();
				else {
					const ok = dlg.getByRole('button', { name: label, exact: true });
					if (await ok.isDisabled()) {
						r.confirmDisabled = true;
						await dlg.getByRole('button', { name: 'Cancel' }).click();
					} else await ok.click();
				}
				await page.waitForTimeout(500);
				r.toasts = await toasts(page);
				r.h1 = norm(await page.getByRole('heading', { level: 1 }).first().textContent());
				r.controls = await controls(page);
				r.db = mask(await dbCase(page, id));
				r.errors = page.errors;
				results.transitions[key] = r;
				await c.close();
			}
		}
	}
}

// 4. Notes, evidence, ownership, summary, Draft SAR, on an active case and as each writing role.
const ACTIVE = IDS['investigating|nosar|a'];
results.writes = {};
async function scenario(name, who, fn, latency = 0, id = ACTIVE) {
	const { c, page } = await ctx(latency);
	await login(page, who);
	await openCase(page, id);
	const r = {};
	try {
		await fn(page, r);
	} catch (e) {
		r.threw = String(e.message).split('\n')[0];
	}
	r.toasts = r.toasts ?? (await toasts(page));
	r.url = page.url().replace(base, '');
	if (!/\/sar\//.test(r.url)) r.controls = await controls(page);
	r.db = mask(await dbCase(page, id));
	r.errors = page.errors;
	results.writes[`${name} ${who}`] = r;
	await c.close();
}
const file = (name, size) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.alloc(size, 65) });
for (const who of ['analyst', 'investigator', 'officer']) {
	for (const text of ['Requested bank statements.', '', '   ', '  padded note  ']) {
		await scenario(`note "${text}"`, who, async (page, r) => {
			await page.getByRole('tab', { name: /Notes/ }).click();
			await page.getByRole('textbox').last().fill(text);
			const add = page.getByRole('button', { name: 'Add note' });
			r.addDisabled = await add.isDisabled();
			if (!r.addDisabled) await add.click();
			await page.waitForTimeout(400);
			r.notesText = norm(await page.locator('main').innerText()).slice(-600);
		});
	}
	for (const files of [[['a.pdf', 0]], [['b.pdf', 1]], [['c.pdf', 10 * 1024 * 1024]], [['d.zip', 10 * 1024 * 1024 + 1]], [['e.pdf', 5], ['f.zip', 10 * 1024 * 1024 + 1], ['g.png', 2048]]]) {
		await scenario(`upload ${files.map((f) => f.join(':')).join(',')}`, who, async (page, r) => {
			await page.getByRole('tab', { name: /Evidence/ }).click();
			await page.locator('input[type=file]').setInputFiles(files.map(([n, s]) => file(n, s)));
			await page.waitForTimeout(600);
			r.toasts = await toasts(page);
			r.files = norm(await page.locator('main').innerText()).slice(-500);
		});
	}
	for (const mode of ['confirm', 'cancel']) {
		await scenario(`remove ${mode}`, who, async (page, r) => {
			await page.getByRole('tab', { name: /Evidence/ }).click();
			const rm = page.getByRole('button', { name: /^Remove / }).first();
			r.removeName = await rm.getAttribute('aria-label');
			await rm.click();
			await page.getByRole('alertdialog').waitFor();
			r.dialog = await dialogState(page);
			await page.getByRole('alertdialog').getByRole('button', { name: mode === 'confirm' ? 'Remove' : 'Cancel', exact: true }).click();
			await page.waitForTimeout(400);
			r.files = norm(await page.locator('main').innerText()).slice(-500);
		});
	}
	for (const v of ['U005', '']) {
		await scenario(`assign "${v}"`, who, async (page, r) => {
			await page.getByLabel('Investigator').selectOption(v);
			await page.waitForTimeout(500);
			r.toasts = await toasts(page);
		});
	}
	for (const v of ['critical', 'low']) {
		await scenario(`priority ${v}`, who, async (page, r) => {
			await page.getByLabel('Priority').selectOption(v);
			await page.waitForTimeout(500);
			r.toasts = await toasts(page);
		});
	}
	for (const [text, mode] of [['New summary text', 'save'], ['', 'save'], ['Discarded', 'cancel']]) {
		await scenario(`summary "${text}" ${mode}`, who, async (page, r) => {
			await page.getByRole('button', { name: 'Edit' }).click();
			const ta = page.locator('main textarea').first();
			r.draftStart = await ta.inputValue();
			await ta.fill(text);
			await page.getByRole('button', { name: mode === 'save' ? 'Save summary' : 'Cancel', exact: true }).click();
			await page.waitForTimeout(400);
			r.toasts = await toasts(page);
			r.overview = norm(await page.locator('main').innerText()).slice(0, 1200);
		});
	}
	await scenario('draft SAR', who, async (page, r) => {
		await page.getByRole('button', { name: 'Draft SAR' }).click();
		await page.waitForURL(/\/sar\//, { timeout: 5000 });
		r.toasts = await toasts(page);
	});
	// In flight, with a slow back end: what is disabled while each write runs.
	for (const act of ['draft SAR', 'note', 'transition', 'assign', 'upload', 'summary']) {
		await scenario(`in flight ${act}`, who, async (page, r) => {
			await page.evaluate(() => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true })));
			await page.reload();
			await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 10000 });
			await page.waitForTimeout(300);
			if (act === 'draft SAR') await page.getByRole('button', { name: 'Draft SAR' }).click();
			if (act === 'note') {
				await page.getByRole('tab', { name: /Notes/ }).click();
				await page.getByRole('textbox').last().fill('slow note');
				await page.getByRole('button', { name: 'Add note' }).click();
			}
			if (act === 'transition') {
				await page.getByRole('button', { name: 'Submit for QA review' }).click();
				await page.getByRole('alertdialog').getByRole('button', { name: 'Submit for QA review' }).click();
			}
			if (act === 'assign') await page.getByLabel('Investigator').selectOption('U005');
			if (act === 'upload') {
				await page.getByRole('tab', { name: /Evidence/ }).click();
				await page.locator('input[type=file]').setInputFiles([file('slow.pdf', 10)]);
			}
			if (act === 'summary') {
				await page.getByRole('button', { name: 'Edit' }).click();
				await page.locator('main textarea').first().fill('slow summary');
				await page.getByRole('button', { name: 'Save summary' }).click();
			}
			await page.waitForTimeout(500);
			r.during = await controls(page);
			await page.waitForTimeout(3500);
			r.toasts = await toasts(page);
		});
	}
}

writeFileSync(out, JSON.stringify(results, null, 1));
await browser.close();
console.log('done', Object.keys(results.controls).length, Object.keys(results.transitions).length, Object.keys(results.writes).length);
