// Side-by-side of the case detail page's actions: node sbs.mjs <baseURL> <out.json> [scenario-filter]
// Drives the app as a user, records what the page shows and what the in-browser mock DB holds afterwards.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/head/package.json');
const { chromium } = require('@playwright/test');

const [base, outFile, filter] = process.argv.slice(2);
const FIX = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/old/e2e/fixtures';
const USERS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};
const LOCALE = process.argv[5] || 'en-US';
const TZ = process.argv[6] || 'UTC';

const browser = await chromium.launch();
const out = {};

async function newPage() {
	const ctx = await browser.newContext({ baseURL: base, locale: LOCALE, timezoneId: TZ, viewport: { width: 1440, height: 900 } });
	const page = await ctx.newPage();
	await page.route('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(`${FIX}/countries.json`, 'utf8') }));
	await page.route('https://open.er-api.com/v6/latest/USD', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(`${FIX}/fx-latest-usd.json`, 'utf8') }));
	await page.addInitScript(() => {
		if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
	});
	const errors = [];
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text()) && errors.push(`console: ${m.text()}`));
	return { ctx, page, errors };
}

async function login(page, persona) {
	await page.goto('/login');
	await page.getByLabel('Work email').fill(USERS[persona]);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.getByRole('button', { name: 'Account menu' }).waitFor();
}

async function openCase(page, id) {
	await page.goto(`/cases/${id}`);
	await page.getByRole('heading', { level: 1, name: id }).waitFor();
	await page.waitForTimeout(150);
}

const db = async (page) => (await page.waitForTimeout(500), page).evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb') || 'null'));

/** Every control in the main area: buttons, selects, textareas, file inputs. */
async function controls(page) {
	return page.evaluate(() => {
		const main = document.querySelector('main') || document.body;
		const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) || el.type === 'file';
		const name = (el) => (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
		const label = (el) => {
			const l = el.closest('label');
			const s = l?.querySelector('.field__label');
			return (s?.textContent || el.getAttribute('aria-label') || '').trim();
		};
		return {
			buttons: [...main.querySelectorAll('button')].filter(vis).map((b) => ({ name: name(b), disabled: b.disabled, title: b.getAttribute('title'), cls: [...b.classList].filter((c) => c.startsWith('btn')).sort().join(' ') })),
			selects: [...main.querySelectorAll('select')].filter(vis).map((s) => ({ label: label(s), disabled: s.disabled, value: s.value, options: [...s.options].map((o) => `${o.value}=${o.textContent.trim()}`) })),
			textareas: [...main.querySelectorAll('textarea')].filter(vis).map((t) => ({ disabled: t.disabled, value: t.value, placeholder: t.getAttribute('placeholder') })),
			files: [...main.querySelectorAll('input[type=file]')].map((f) => ({ multiple: f.multiple, disabled: f.disabled })),
			dropzone: !!main.querySelector('.dropzone'),
			heading: document.querySelector('h1')?.closest('header, .page-header')?.textContent.replace(/\s+/g, ' ').trim() ?? null
		};
	});
}

async function snapshot(page) {
	const r = {};
	for (const tab of ['Overview', 'Notes', 'Evidence']) {
		await page.getByRole('tab', { name: new RegExp(tab) }).click();
		await page.waitForTimeout(80);
		r[tab] = await controls(page);
	}
	return r;
}

async function toasts(page) {
	await page.waitForTimeout(250);
	return page.evaluate(() => [...document.querySelectorAll('.toasts > *')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()));
}

async function dialogInfo(page) {
	const d = page.getByRole('alertdialog');
	await d.waitFor();
	await page.waitForTimeout(300);
	return d.evaluate((el) => {
		const ta = el.querySelector('textarea');
		const lab = ta ? (el.querySelector(`label[for="${ta.id}"]`)?.textContent || ta.closest('label')?.textContent || ta.getAttribute('aria-label') || '') : null;
		const buttons = [...el.querySelectorAll('button')].map((b) => ({ name: (b.getAttribute('aria-label') || b.textContent).replace(/\s+/g, ' ').trim(), disabled: b.disabled, cls: [...b.classList].filter((c) => c.startsWith('btn')).sort().join(' ') }));
		const labelled = el.getAttribute('aria-labelledby');
		return {
			name: (labelled && document.getElementById(labelled)?.textContent.trim()) || el.getAttribute('aria-label'),
			text: el.textContent.replace(/\s+/g, ' ').trim(),
			commentLabel: lab ? lab.replace(/\s+/g, ' ').trim() : null,
			focusIsTextarea: document.activeElement === ta,
			buttons
		};
	});
}

/** The case's record and the audit and SAR rows a scenario added, timestamps and random parts masked. */
function mask(v) {
	return JSON.parse(
		JSON.stringify(v)
			.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, '<ISO>')
			.replace(/(-F\d+-)\d+/g, '$1<rnd>')
	);
}
function delta(before, after, caseId) {
	const c = after.cases.find((x) => x.id === caseId);
	const cb = before.cases.find((x) => x.id === caseId);
	const audit = after.audit.filter((a) => !before.audit.some((b) => b.id === a.id));
	const sars = after.sars.filter((s) => !before.sars.some((b) => b.id === s.id));
	return mask({ caseChanged: JSON.stringify(c) !== JSON.stringify(cb), case: c, audit, sars });
}

async function scenario(name, persona, caseId, act) {
	if (filter && !name.includes(filter)) return;
	const { ctx, page, errors } = await newPage();
	try {
		await login(page, persona);
		await openCase(page, caseId);
		const before = await db(page);
		const rec = await act(page);
		await page.waitForTimeout(300);
		const after = await db(page);
		out[name] = { ...rec, url: page.url().replace(base, ''), toasts: await toasts(page), db: delta(before, after, caseId), errors };
	} catch (e) {
		out[name] = { error: String(e.message).split('\n')[0], errors };
	}
	await ctx.close();
}

// Find a case for each status from the seed (read once, signed in as admin).
const { ctx: c0, page: p0 } = await newPage();
await login(p0, 'admin');
const seed = await db(p0);
await c0.close();
const byStatus = {};
for (const c of seed.cases) (byStatus[c.status] ??= []).push(c.id);
const pick = {};
for (const [s, ids] of Object.entries(byStatus)) pick[s] = ids.slice(0, 2);
// A case with a SAR and one without, per status, where the seed has them.
const withSar = (s, has) => seed.cases.find((c) => c.status === s && !!c.sarId === has)?.id;
out._cases = { byStatusCount: Object.fromEntries(Object.entries(byStatus).map(([k, v]) => [k, v.length])), pick };

const STATUSES = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed', 'closed'];
const PERSONAS = ['analyst', 'investigator', 'officer', 'admin'];

// 1. The page's write controls for each persona and status, with and without a SAR.
for (const s of STATUSES) {
	for (const has of [false, true]) {
		const id = withSar(s, has);
		if (!id) continue;
		for (const p of PERSONAS) await scenario(`controls ${s} sar=${has} ${p}`, p, id, async (page) => ({ snap: await snapshot(page) }));
	}
}

// 2. Each transition: the dialog, the empty-comment state, confirm with a comment, cancel, and confirm without a comment.
const LABELS = {
	open: ['Start investigation', 'Close (no action)'],
	investigating: ['Submit for QA review', 'Close (no action)'],
	pending_review: ['Return to investigator', 'Escalate for SAR', 'Approve closure'],
	escalated: ['Mark SAR filed', 'Close without SAR'],
	sar_filed: ['Close case'],
	closed: ['Reopen case']
};
for (const s of STATUSES) {
	const id = pick[s]?.[0];
	if (!id) continue;
	for (const label of LABELS[s]) {
		for (const mode of ['comment', 'blank', 'spaces', 'cancel', 'escape']) {
			await scenario(`transition ${s} "${label}" ${mode}`, 'admin', id, async (page) => {
				await page.getByRole('button', { name: label, exact: true }).click();
				const dlg = await dialogInfo(page);
				const d = page.getByRole('alertdialog');
				if (mode === 'cancel') await d.getByRole('button', { name: 'Cancel' }).click();
				else if (mode === 'escape') await page.keyboard.press('Escape');
				else {
					const ta = d.locator('textarea');
					if (mode === 'comment') await ta.fill('  Checked "all" <evidence> – ok  ');
					if (mode === 'spaces') await ta.fill('   ');
					const btn = d.getByRole('button', { name: label, exact: true });
					dlg.confirmDisabledAfterFill = await btn.isDisabled();
					if (!dlg.confirmDisabledAfterFill) await btn.click();
					else await d.getByRole('button', { name: 'Cancel' }).click();
				}
				await page.waitForTimeout(300);
				return { dlg, after: await controls(page) };
			});
		}
	}
}
// Investigator on pending review: a locked QA decision cannot be opened.
await scenario('transition pending_review investigator locked', 'investigator', pick.pending_review[0], async (page) => {
	const b = page.getByRole('button', { name: 'Escalate for SAR', exact: true });
	await b.click({ force: true }).catch(() => {});
	return { dialogs: await page.getByRole('alertdialog').count() };
});

// 3. Summary edit.
for (const [mode, text] of [['text', '  New summary <b>x</b>  '], ['empty', ''], ['cancel', 'dropped']]) {
	await scenario(`summary ${mode}`, 'investigator', pick.investigating[0], async (page) => {
		await page.getByRole('button', { name: 'Edit' }).click();
		const ta = page.locator('main textarea').first();
		const initial = await ta.inputValue();
		await ta.fill(text);
		await page.getByRole('button', { name: mode === 'cancel' ? 'Cancel' : 'Save summary' }).click();
		await page.waitForTimeout(250);
		return { initial, after: await controls(page), prose: await page.locator('main .prose').first().textContent().catch(() => null) };
	});
}

// 4. Notes.
for (const [mode, text] of [['text', '  Requested statements.  '], ['spaces', '   '], ['empty', '']]) {
	await scenario(`note ${mode}`, 'investigator', pick.investigating[0], async (page) => {
		await page.getByRole('tab', { name: /Notes/ }).click();
		await page.locator('main textarea').last().fill(text);
		const add = page.getByRole('button', { name: 'Add note' });
		const disabled = await add.isDisabled();
		if (!disabled) await add.click();
		await page.waitForTimeout(250);
		return { addDisabled: disabled, after: await controls(page), tabs: await page.getByRole('tab').allTextContents() };
	});
}

// 5. Evidence: sizes around 10 MB, a zero-byte file, several files at once, then removal.
const MB10 = 10 * 1024 * 1024;
const FILESETS = {
	zero: [['empty.txt', 0]],
	one: [['a.pdf', 1]],
	at: [['at-limit.bin', MB10]],
	over: [['over-limit.bin', MB10 + 1]],
	mixed: [['small.pdf', 5], ['big.zip', MB10 + 1], ['also small.png', 7]],
	unicode: [['résumé – 日本.pdf', 3]]
};
for (const [k, files] of Object.entries(FILESETS)) {
	await scenario(`upload ${k}`, 'investigator', pick.investigating[0], async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		await page.locator('input[type=file]').setInputFiles(files.map(([name, size]) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.alloc(size) })));
		await page.waitForTimeout(400);
		return { after: await controls(page), tabs: await page.getByRole('tab').allTextContents(), list: await page.locator('main .files li').allTextContents() };
	});
}
for (const mode of ['confirm', 'cancel']) {
	await scenario(`remove evidence ${mode}`, 'investigator', pick.investigating[0], async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		await page.locator('input[type=file]').setInputFiles({ name: 'rm.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
		await page.getByRole('button', { name: 'Remove rm.pdf' }).waitFor();
		await page.getByRole('button', { name: 'Remove rm.pdf' }).click();
		const dlg = await dialogInfo(page);
		await page.getByRole('alertdialog').getByRole('button', { name: mode === 'confirm' ? 'Remove' : 'Cancel', exact: true }).click();
		await page.waitForTimeout(300);
		return { dlg, list: await page.locator('main .files li').allTextContents() };
	});
}

// 6. Ownership.
for (const [mode, label, value] of [['team', 'Investigator', ''], ['carlos', 'Investigator', 'U005'], ['prio-low', 'Priority', 'low'], ['prio-critical', 'Priority', 'critical']]) {
	await scenario(`ownership ${mode}`, 'officer', pick.investigating[0], async (page) => {
		await page.getByLabel(label).selectOption(value);
		await page.waitForTimeout(400);
		const now = await controls(page);
		await page.reload();
		await page.getByRole('heading', { level: 1 }).waitFor();
		await page.waitForTimeout(200);
		return { now, reloaded: await controls(page) };
	});
}

// 7. Draft SAR, for each persona that sees the button.
for (const p of ['investigator', 'officer', 'admin']) {
	await scenario(`draft sar ${p}`, p, withSar('investigating', false), async (page) => {
		const b = page.getByRole('button', { name: 'Draft SAR' });
		await b.click();
		await page.waitForURL(/\/sar\//, { timeout: 5000 }).catch(() => {});
		return {};
	});
}

writeFileSync(outFile, JSON.stringify(out, null, 1));
await browser.close();
console.log(`${Object.keys(out).length - 1} scenarios -> ${outFile}`);
