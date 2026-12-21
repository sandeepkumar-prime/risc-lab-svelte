// Side-by-side harness for the case detail page's actions.
// node sbs.mjs <baseURL> <out.json> <group...>   groups: matrix actions fail busy
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const [base, out, ...groups] = process.argv.slice(2);
const P = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	investigator2: 'carlos.mendes@riskguard.demo',
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
};
const browser = await chromium.launch();
const results = {};
const RUN_START = Date.now();

async function ctx(settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }) {
	const context = await browser.newContext({ baseURL: base, locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1440, height: 900 } });
	await context.addInitScript((s) => {
		if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify(s));
		window.__fail = false;
		Math.random = () => (window.__fail ? 0 : 0.999);
	}, settings);
	const page = await context.newPage();
	page.__errors = [];
	page.on('pageerror', (e) => page.__errors.push('pageerror: ' + e.message));
	page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) page.__errors.push('console: ' + m.text()); });
	await page.route(/cdn\.jsdelivr|open\.er-api/, (r) => r.abort());
	return { context, page };
}
async function login(page, persona) {
	await page.goto('/login');
	await page.getByLabel('Work email').fill(P[persona]);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.waitForURL(/dashboard/);
	await page.getByRole('button', { name: 'Account menu' }).waitFor();
}
async function open(page, id) {
	await page.goto('/cases/' + id);
	await Promise.race([
		page.getByRole('heading', { level: 1, name: id }).waitFor({ timeout: 8000 }),
		page.getByText('Could not load case').waitFor({ timeout: 8000 })
	]).catch(() => {});
	await page.waitForTimeout(250);
}
const db = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb') || 'null'));

function maskVal(v) {
	if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
		const t = Date.parse(v);
		if (Math.abs(t - RUN_START) < 3 * 3600 * 1000) return '<now>';
	}
	return v;
}
function diff(a, b, path = '', outArr = []) {
	if (JSON.stringify(a) === JSON.stringify(b)) return outArr;
	if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
		if (Array.isArray(a)) {
			// match by id when present
			const key = (x, i) => (x && typeof x === 'object' && 'id' in x ? 'id=' + x.id : 'i=' + i);
			const ma = new Map(a.map((x, i) => [key(x, i), x]));
			const mb = new Map(b.map((x, i) => [key(x, i), x]));
			for (const k of new Set([...ma.keys(), ...mb.keys()])) diff(ma.get(k), mb.get(k), path + '[' + k + ']', outArr);
		} else {
			for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path + '.' + k, outArr);
		}
		return outArr;
	}
	outArr.push({ path, before: mask(a), after: mask(b) });
	return outArr;
}
function mask(x) {
	if (x === undefined) return '<absent>';
	return JSON.parse(JSON.stringify(x), (k, v) => maskVal(v));
}
async function snap(page) {
	const main = page.getByRole('main');
	return page.evaluate(() => {
		const m = document.querySelector('main') || document.body;
		const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
		const name = (el) => (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim();
		const labelOf = (el) => {
			const l = el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
			return l ? l.innerText.replace(/\s+/g, ' ').trim().split(' ')[0] + '|' + (el.getAttribute('aria-label') || '') : el.getAttribute('aria-label') || '';
		};
		return {
			url: location.pathname,
			h1: (document.querySelector('h1')?.innerText || '').replace(/\s+/g, ' ').trim(),
			buttons: [...m.querySelectorAll('button')].filter(vis).map((b) => ({ n: name(b), dis: b.disabled, title: b.getAttribute('title') })),
			selects: [...m.querySelectorAll('select')].filter(vis).map((s) => ({ l: labelOf(s), dis: s.disabled, v: s.value, opts: [...s.options].map((o) => o.value + ':' + o.text.trim()) })),
			textareas: [...m.querySelectorAll('textarea')].filter(vis).map((t) => ({ l: labelOf(t), dis: t.disabled, v: t.value, ph: t.placeholder })),
			files: [...m.querySelectorAll('input[type=file]')].map((f) => ({ dis: f.disabled, multiple: f.multiple })),
			links: [...m.querySelectorAll('a')].filter(vis).map((a) => name(a) + '->' + a.getAttribute('href')).filter((s) => /sar|cases/.test(s)),
			toasts: [...document.querySelectorAll('.toasts > *')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()),
			dialog: (() => {
				const d = document.querySelector('[role=alertdialog]');
				if (!d) return null;
				const lab = d.getAttribute('aria-labelledby');
				return {
					name: d.getAttribute('aria-label') || (lab && document.getElementById(lab)?.innerText) || '',
					text: d.innerText.replace(/\s+/g, ' ').trim(),
					buttons: [...d.querySelectorAll('button')].map((b) => ({ n: name(b), dis: b.disabled, cls: b.className })),
					textareas: [...d.querySelectorAll('textarea')].map((t) => ({ v: t.value, req: t.required })),
					focused: document.activeElement?.tagName + ':' + (document.activeElement?.closest('[role=alertdialog]') ? 'in' : 'out')
				};
			})()
		};
	});
}
async function tabSnap(page, tab) {
	const t = page.getByRole('tab', { name: new RegExp(tab) });
	if (await t.count()) { await t.first().click(); await page.waitForTimeout(150); }
	return snap(page);
}

const CASES_ALL = ['CS-02053','CS-02051','CS-02052','CS-02001','CS-02002','CS-02055','CS-02045','CS-02042','CS-02003','CS-02004','CS-02006','CS-02007','CS-02005','CS-02047','CS-02008','CS-02009','CS-02050','CS-02010','CS-02011','CS-02012','CS-02013','CS-02014','CS-02015','CS-02043','CS-02016','CS-02017','CS-02018','CS-02019','CS-02020','CS-02054','CS-02021','CS-02023','CS-02022','CS-02025','CS-02027','CS-02024','CS-02026','CS-02028','CS-02029','CS-02032','CS-02031','CS-02030','CS-02033','CS-02049','CS-02034','CS-02035','CS-02036','CS-02048','CS-02038','CS-02037','CS-02039','CS-02046','CS-02040','CS-02044','CS-02041'];
const REPS = ['CS-02051', 'CS-02001', 'CS-02053', 'CS-02055', 'CS-02042', 'CS-02010', 'CS-02007'];
const SKIP = /^(Account menu|Toggle|Notifications|Search|Menu|Theme)/;

// Run one scenario in a fresh context and record what changed.
async function scenario(key, persona, id, fn, settings) {
	const { context, page } = await ctx(settings);
	try {
		await login(page, persona);
		await open(page, id);
		const before = await db(page);
		const rec = await fn(page);
		await page.waitForTimeout(700);
		const after = await db(page);
		rec.final = await snap(page);
		rec.dbDiff = diff(before, after).filter((d) => !/^\.seededAt/.test(d.path));
		rec.errors = page.__errors;
		results[key] = rec;
	} catch (e) {
		results[key] = { error: String(e.message).split('\n')[0] };
	} finally {
		await context.close();
	}
}

async function headerButtons(page) {
	const s = await snap(page);
	return s.buttons.filter((b) => !b.dis && !SKIP.test(b.n) && !/^(Edit|Draft SAR|Retry|Try again|Profile)$/.test(b.n) && !/^(Overview|Transactions|Notes|Evidence|Timeline)/.test(b.n)).map((b) => b.n);
}

if (groups.includes('matrix')) {
	for (const persona of Object.keys(P)) {
		const { context, page } = await ctx();
		await login(page, persona);
		for (const id of CASES_ALL) {
			await open(page, id);
			const o = await snap(page);
			const notes = await tabSnap(page, 'Notes');
			const ev = await tabSnap(page, 'Evidence');
			results[`matrix ${persona} ${id}`] = { overview: o, notes: { buttons: notes.buttons, textareas: notes.textareas }, evidence: { buttons: ev.buttons, files: ev.files } };
		}
		results[`matrix ${persona} errors`] = page.__errors;
		await context.close();
	}
}

if (groups.includes('actions')) {
	// Every enabled transition on each representative case, for each writing persona: comment given.
	for (const persona of ['investigator', 'investigator2', 'officer', 'admin']) {
		for (const id of REPS) {
			const { context, page } = await ctx();
			await login(page, persona);
			await open(page, id);
			const labels = (await headerButtons(page)).filter((n) => !/^(Add note|Save summary|Cancel|Remove )/.test(n));
			await context.close();
			for (const label of labels) {
				for (const variant of ['comment', 'nocomment', 'cancel', 'escape']) {
					await scenario(`transition ${persona} ${id} ${label} ${variant}`, persona, id, async (page) => {
						await page.getByRole('main').getByRole('button', { name: label, exact: true }).first().click();
						const dlg = page.getByRole('alertdialog');
						await dlg.waitFor({ timeout: 3000 });
						const opened = await snap(page);
						if (variant === 'cancel') await dlg.getByRole('button', { name: 'Cancel' }).click();
						else if (variant === 'escape') await page.keyboard.press('Escape');
						else {
							const tb = dlg.getByRole('textbox');
							if (variant === 'comment' && (await tb.count())) await tb.fill('Verifier comment ' + label);
							const confirm = dlg.getByRole('button', { name: label, exact: true });
							if (await confirm.isEnabled()) await confirm.click();
							else await dlg.getByRole('button', { name: 'Cancel' }).click();
						}
						await page.waitForTimeout(400);
						return { opened, after: await snap(page) };
					});
				}
			}
		}
	}
	// Ownership: every investigator option and the team queue; every priority.
	for (const persona of ['officer', 'investigator']) {
		for (const id of ['CS-02051', 'CS-02001', 'CS-02053']) {
			for (const v of ['', 'U004', 'U005', 'U007', 'U003', 'U006']) {
				await scenario(`assign ${persona} ${id} '${v}'`, persona, id, async (page) => {
					const sel = page.getByLabel('Investigator');
					const opts = await sel.locator('option').evaluateAll((os) => os.map((o) => o.value));
					if (!opts.includes(v)) return { skipped: 'no option ' + v, opts };
					await sel.selectOption(v);
					await page.waitForTimeout(400);
					return { after: await snap(page) };
				});
			}
			for (const v of ['critical', 'high', 'medium', 'low']) {
				await scenario(`priority ${persona} ${id} ${v}`, persona, id, async (page) => {
					await page.getByLabel('Priority').selectOption(v);
					await page.waitForTimeout(400);
					return { after: await snap(page) };
				});
			}
		}
	}
	// Summary: open the editor, cancel; save a new text; save empty; save unchanged.
	for (const [variant, text] of [['cancel', 'X'], ['new', 'A new summary from the verifier, with “quotes” & <b>tags</b>.'], ['empty', ''], ['same', null], ['spaces', '   ']]) {
		for (const id of ['CS-02051', 'CS-02053', 'CS-02042', 'CS-02010']) {
			await scenario(`summary ${variant} ${id}`, 'investigator', id, async (page) => {
				const edit = page.getByRole('main').getByRole('button', { name: 'Edit', exact: true });
				if (!(await edit.count())) return { noEdit: true, s: await snap(page) };
				await edit.click();
				await page.waitForTimeout(150);
				const opened = await snap(page);
				const ta = page.getByRole('main').locator('textarea').first();
				if (variant === 'cancel') { await ta.fill(text); await page.getByRole('main').getByRole('button', { name: 'Cancel', exact: true }).click(); }
				else { if (text !== null) await ta.fill(text); await page.getByRole('button', { name: 'Save summary' }).click(); }
				await page.waitForTimeout(400);
				return { opened, after: await snap(page) };
			});
		}
	}
	// Notes.
	for (const id of ['CS-02051', 'CS-02042', 'CS-02007']) {
		for (const text of ['Requested bank statements.', '  padded note  ', 'x', '']) {
			await scenario(`note ${id} '${text}'`, 'investigator', id, async (page) => {
				await page.getByRole('tab', { name: /Notes/ }).click();
				const opened = await snap(page);
				const tb = page.getByRole('main').getByRole('textbox').last();
				if (!(await tb.count())) return { opened, noBox: true };
				await tb.fill(text);
				const add = page.getByRole('button', { name: 'Add note' });
				const enabled = await add.isEnabled();
				if (enabled) await add.click();
				await page.waitForTimeout(400);
				return { opened, enabled, after: await snap(page) };
			});
		}
	}
	// Evidence: sizes around the 10 MB edge, several files at once, removal.
	const MB10 = 10 * 1024 * 1024;
	const sets = {
		zero: [{ name: 'empty.txt', size: 0 }],
		one: [{ name: 'a.pdf', size: 1 }],
		edge: [{ name: 'exact-10mb.bin', size: MB10 }],
		over: [{ name: 'over-10mb.zip', size: MB10 + 1 }],
		mixed: [{ name: 'ok-1.pdf', size: 2048 }, { name: 'big.zip', size: MB10 + 5 }, { name: 'ok-2.png', size: 4096 }],
		unicode: [{ name: 'résumé – março.pdf', size: 777 }]
	};
	for (const id of ['CS-02051', 'CS-02042']) {
		for (const [k, files] of Object.entries(sets)) {
			await scenario(`upload ${id} ${k}`, 'investigator', id, async (page) => {
				await page.getByRole('tab', { name: /Evidence/ }).click();
				await page.locator('input[type=file]').setInputFiles(files.map((f) => ({ name: f.name, mimeType: 'application/octet-stream', buffer: Buffer.alloc(f.size) })));
				await page.waitForTimeout(600);
				return { after: await snap(page) };
			});
		}
	}
	for (const id of ['CS-02001', 'CS-02052']) {
		for (const variant of ['confirm', 'cancel', 'escape']) {
			await scenario(`remove ${id} ${variant}`, 'investigator', id, async (page) => {
				await page.getByRole('tab', { name: /Evidence/ }).click();
				await page.waitForTimeout(150);
				const btn = page.getByRole('button', { name: /^Remove / }).first();
				await btn.click();
				const dlg = page.getByRole('alertdialog');
				await dlg.waitFor({ timeout: 3000 });
				const opened = await snap(page);
				if (variant === 'confirm') await dlg.getByRole('button', { name: 'Remove', exact: true }).click();
				else if (variant === 'cancel') await dlg.getByRole('button', { name: 'Cancel' }).click();
				else await page.keyboard.press('Escape');
				await page.waitForTimeout(400);
				return { opened, after: await snap(page) };
			});
		}
	}
	// Draft SAR.
	for (const persona of ['investigator', 'officer', 'admin']) {
		for (const id of ['CS-02051', 'CS-02053', 'CS-02001']) {
			await scenario(`draftsar ${persona} ${id}`, persona, id, async (page) => {
				await page.getByRole('button', { name: 'Draft SAR' }).click();
				await page.waitForTimeout(900);
				return { after: await snap(page) };
			});
		}
	}
}

if (groups.includes('fail')) {
	const S = { minLatency: 0, maxLatency: 0, failureRate: 0.5, persist: true };
	const failing = async (page, act) => { await page.evaluate(() => (window.__fail = true)); await act(); await page.waitForTimeout(500); await page.evaluate(() => (window.__fail = false)); return snap(page); };
	await scenario('fail transition', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('button', { name: 'Submit for QA review' }).click();
		const dlg = page.getByRole('alertdialog');
		await dlg.getByRole('textbox').fill('c');
		return { after: await failing(page, () => dlg.getByRole('button', { name: 'Submit for QA review' }).click()) };
	}, S);
	await scenario('fail assign', 'officer', 'CS-02051', async (page) => ({ after: await failing(page, () => page.getByLabel('Investigator').selectOption('U005')) }), S);
	await scenario('fail priority', 'officer', 'CS-02051', async (page) => ({ after: await failing(page, () => page.getByLabel('Priority').selectOption('low')) }), S);
	await scenario('fail summary', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }).click();
		await page.getByRole('main').locator('textarea').first().fill('changed summary');
		return { after: await failing(page, () => page.getByRole('button', { name: 'Save summary' }).click()) };
	}, S);
	await scenario('fail note', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('tab', { name: /Notes/ }).click();
		await page.getByRole('main').getByRole('textbox').last().fill('a failed note');
		return { after: await failing(page, () => page.getByRole('button', { name: 'Add note' }).click()) };
	}, S);
	await scenario('fail upload', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		return { after: await failing(page, () => page.locator('input[type=file]').setInputFiles({ name: 'f.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) })) };
	}, S);
	await scenario('fail remove', 'investigator', 'CS-02001', async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		await page.getByRole('button', { name: /^Remove / }).first().click();
		return { after: await failing(page, () => page.getByRole('alertdialog').getByRole('button', { name: 'Remove', exact: true }).click()) };
	}, S);
	await scenario('fail draftsar', 'investigator', 'CS-02051', async (page) => ({ after: await failing(page, () => page.getByRole('button', { name: 'Draft SAR' }).click()) }), S);
}

if (groups.includes('busy')) {
	const S = { minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true };
	const mid = async (page, act) => { await act(); await page.waitForTimeout(400); const s = await snap(page); await page.waitForTimeout(1600); return s; };
	const tabsAt = async (page) => { const n = await tabSnap(page, 'Notes'); const e = await tabSnap(page, 'Evidence'); await tabSnap(page, 'Overview'); return { notes: n.buttons.concat(n.textareas), ev: e.buttons.concat(e.files) }; };
	await scenario('busy draftsar', 'investigator', 'CS-02051', async (page) => ({ mid: await mid(page, () => page.getByRole('button', { name: 'Draft SAR' }).click()) }), S);
	await scenario('busy draftsar tabs', 'investigator', 'CS-02051', async (page) => { await page.getByRole('button', { name: 'Draft SAR' }).click(); await page.waitForTimeout(200); return { mid: await tabsAt(page) }; }, S);
	await scenario('busy transition', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('button', { name: 'Submit for QA review' }).click();
		const dlg = page.getByRole('alertdialog');
		await dlg.getByRole('textbox').fill('c');
		return { mid: await mid(page, () => dlg.getByRole('button', { name: 'Submit for QA review' }).click()) };
	}, S);
	await scenario('busy assign', 'officer', 'CS-02051', async (page) => ({ mid: await mid(page, () => page.getByLabel('Investigator').selectOption('U005')) }), S);
	await scenario('busy priority', 'officer', 'CS-02051', async (page) => ({ mid: await mid(page, () => page.getByLabel('Priority').selectOption('low')) }), S);
	await scenario('busy summary', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }).click();
		await page.getByRole('main').locator('textarea').first().fill('changed');
		return { mid: await mid(page, () => page.getByRole('button', { name: 'Save summary' }).click()) };
	}, S);
	await scenario('busy note', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('tab', { name: /Notes/ }).click();
		await page.getByRole('main').getByRole('textbox').last().fill('slow note');
		return { mid: await mid(page, () => page.getByRole('button', { name: 'Add note' }).click()) };
	}, S);
	await scenario('busy upload', 'investigator', 'CS-02051', async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		return { mid: await mid(page, () => page.locator('input[type=file]').setInputFiles({ name: 'f.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) })) };
	}, S);
	await scenario('busy remove', 'investigator', 'CS-02001', async (page) => {
		await page.getByRole('tab', { name: /Evidence/ }).click();
		await page.getByRole('button', { name: /^Remove / }).first().click();
		return { mid: await mid(page, () => page.getByRole('alertdialog').getByRole('button', { name: 'Remove', exact: true }).click()) };
	}, S);
}

writeFileSync(out, JSON.stringify(results, null, 1));
await browser.close();
console.log('scenarios', Object.keys(results).length, 'errors', Object.values(results).filter((r) => r.error).length);
