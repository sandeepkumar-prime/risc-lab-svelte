// A survivor of the card specs, run against everything the pipeline runs on the page: the whole unit suite and the
// e2e case-detail and case-actions projects on a build of the mutant. node mutant-full.mjs <M-id> <port>
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync, spawnSync, spawn } from 'node:child_process';
import { join } from 'node:path';

const ROOT = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/mut';
const H = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/harness';
const LOG = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/v3/mutants-full.log';
const PAGE = 'src/routes/(app)/cases/[id]/+page.svelte';
const CD = 'src/routes/(app)/cases/[id]/case-detail.ts';
const CASES = 'src/lib/core/services/cases.ts';
const M = {
	M7: [[CD, PAGE, CASES], /size:\s*([\w.]+)\.size/g, 'size: 0'],
	M10: [[CD, PAGE], /'Case updated'/g, "'Case saved'"],
	M15: [[CD, PAGE], /'Evidence uploaded'/g, "'Uploaded'"],
	M23: [[CD, PAGE], /noteBusy\s*=\s*true/g, 'noteBusy = false']
};
const [id, port] = process.argv.slice(2);
const [files, re, rep] = M[id];
let where = [];
for (const f of files) {
	const p = join(ROOT, f);
	const src = readFileSync(p, 'utf8');
	const n = (src.match(re) || []).length;
	if (n) { writeFileSync(p, src.replace(re, rep)); where.push(f.split('/').pop() + 'x' + n); }
}
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const unit = spawnSync('node', [join(ROOT, 'node_modules/vitest/vitest.mjs'), '--run', '--root', ROOT], { encoding: 'utf8', timeout: 900000, cwd: ROOT });
const uo = strip(unit.stdout + unit.stderr);
const unitSum = (uo.match(/Tests\s+(.*)/) || [])[1];
const unitFailed = [...new Set([...uo.matchAll(/(?:×|FAIL)\s+[^\n]*?((?:AC|RISC)[^\n]{0,100})/g)].map((x) => x[1].trim()))].slice(0, 3).join(' | ');
const b = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', cwd: ROOT, timeout: 600000 });
let e2eSum = 'build failed';
if (b.status === 0) {
	const srv = spawn('node', [join(H, 'serve.mjs'), join(ROOT, 'build'), port], { stdio: 'ignore' });
	await new Promise((r) => setTimeout(r, 800));
	const e = spawnSync('npx', ['playwright', 'test', '-c', 'playwright.pages.config.ts', '--project', 'case-actions-desktop', '--project', 'case-detail-desktop', '--reporter=line', '--retries=0', '--output', join(H, '..', 'pw-' + id)], { encoding: 'utf8', cwd: ROOT, env: { ...process.env, BASE_URL: 'http://127.0.0.1:' + port }, timeout: 600000 });
	const eo = strip(e.stdout + e.stderr);
	e2eSum = [...eo.matchAll(/^\s+(\d+ (?:passed|failed)[^\n]*)/gm)].map((x) => x[1]).join(', ') + ' ' + [...eo.matchAll(/\[case-[a-z-]+\] › [^›]+› [^›]+› ([^\n]+?)\s*$/gm)].filter((x) => /^\s+\d+\)/.test(eo.slice(Math.max(0, x.index - 10), x.index + 5)) || true).map((x) => x[1]).slice(0, 0).join('');
	const fails = [...eo.matchAll(/^\s+\d+\) \[case-[a-z-]+\] › [^\n]*› ([^\n›]+?)\s*$/gm)].map((x) => x[1].trim());
	e2eSum += fails.length ? ' FAILED: ' + [...new Set(fails)].join(' | ') : '';
	srv.kill();
}
execFileSync('git', ['-C', ROOT, 'checkout', 'HEAD', '--', 'src']);
const line = `${id}\t${where.join(',')}\tunit: ${unitSum} ${unitFailed}\te2e: ${e2eSum}`;
console.log(line);
appendFileSync(LOG, line + '\n');
