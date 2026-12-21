// node mutants.mjs <mutants.json> <out.json>: for each mutant, restore the copy, apply, run the card's unit tests (and e2e when asked), record.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
const MUT = new URL('../mut/', import.meta.url).pathname;
const [listFile, outFile] = process.argv.slice(2);
const list = JSON.parse(readFileSync(listFile, 'utf8'));
const results = [];
const run = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: MUT, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 64 << 20 });
for (const m of list) {
	execFileSync('git', ['-C', MUT, 'checkout', '--', '.']);
	const file = MUT + m.file;
	const ap = run('node', [new URL('./mutate.mjs', import.meta.url).pathname, file, m.search, m.replace, ...(m.nth ? [String(m.nth)] : [])]);
	const r = { id: m.id, what: m.what, applied: ap.stdout.trim() };
	if (ap.status !== 0) { results.push(r); console.log(m.id, 'NOT APPLIED'); continue; }
	const u = run('npx', ['vitest', '--run', 'src/acceptance/risc-53']);
	const uo = u.stdout + u.stderr;
	r.unitFailed = [...uo.matchAll(/FAIL .*?> (AC\d[^\n]*)/g)].map((x) => x[1].trim());
	r.unitExit = u.status;
	if (m.e2e) {
		const b = run('npm', ['run', 'build']);
		if (b.status !== 0) r.build = 'failed';
		else {
			const srv = (await import('node:child_process')).spawn('npx', ['vite', 'preview', '--port', '4517', '--strictPort'], { cwd: MUT, stdio: 'ignore' });
			await new Promise((s) => setTimeout(s, 3000));
			const e = run('npx', ['playwright', 'test', '-c', 'playwright.pages.config.ts', '--project', 'transactions-desktop', '--project', 'transactions-phone', '--reporter', 'line', '--retries', '0'], { BASE_URL: 'http://localhost:4517' });
			srv.kill();
			const eo = e.stdout + e.stderr;
			r.e2eExit = e.status;
			r.e2eFailed = [...new Set([...eo.matchAll(/\d+\) \[[^\]]+\] › [^\n]*? › ([^\n]+?)\s*$/gm)].map((x) => x[1].trim()))];
			r.e2eSummary = (eo.match(/\d+ (passed|failed)[^\n]*/g) ?? []).join('; ');
		}
	}
	r.verdict = r.unitExit !== 0 || (r.e2eExit ?? 0) !== 0 ? 'KILLED' : 'SURVIVED';
	results.push(r);
	console.log(m.id, r.verdict, r.applied, 'unit:', r.unitFailed.length, 'e2e:', r.e2eSummary ?? '-');
}
execFileSync('git', ['-C', MUT, 'checkout', '--', '.']);
writeFileSync(outFile, JSON.stringify(results, null, 1));
