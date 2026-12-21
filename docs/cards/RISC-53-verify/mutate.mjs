// Mechanical mutants of one file, made without reading it: each operator occurrence is changed alone in a copy of
// the repository, and the given test command runs. usage: node mutate.mjs <repo> <copy dir> <file> <out json> <test cmd>
// The copy shares the repository's node_modules by symlink. Prints killed/survived per mutant (line and operator only).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const [repo, copy, file, out, cmd] = process.argv.slice(2);
if (existsSync(copy)) rmSync(copy, { recursive: true, force: true });
mkdirSync(copy, { recursive: true });
cpSync(repo, copy, { recursive: true, filter: (s) => !s.includes('/node_modules') && !s.endsWith('/build') && !s.includes('/.svelte-kit') });
symlinkSync(join(repo, 'node_modules'), join(copy, 'node_modules'));
const target = join(copy, file);
const original = readFileSync(target, 'utf8');
const OPS = [
	['===', '!=='], ['!==', '==='], ['<=', '<'], ['>=', '>'], [' < ', ' <= '], [' > ', ' >= '], ['&&', '||'], ['||', '&&'],
	[' + ', ' - '], [' - ', ' + '], [' * ', ' / '], ['true', 'false'], ['false', 'true'], ['.toLowerCase()', ''], ['.trim()', ''],
	['200', '199'], ['25', '24'], ['asc', 'desc'], ['desc', 'asc'], ['!', '']
];
const run = () => { try { execSync(cmd, { cwd: copy, stdio: 'pipe', timeout: 300000 }); return 'pass'; } catch { return 'fail'; } };
const base = run();
const results = [{ baseline: base }];
console.log(`baseline ${base}`);
const lines = original.split('\n');
for (const [from, to] of OPS) {
	for (let i = 0; i < lines.length; i++) {
		const l = lines[i];
		if (/^\s*(\/\/|\*|\/\*|import )/.test(l)) continue;
		let idx = l.indexOf(from);
		while (idx >= 0) {
			if (from === '!' && (l[idx + 1] === '=' )) { idx = l.indexOf(from, idx + 1); continue; }
			const m = lines.slice();
			m[i] = l.slice(0, idx) + to + l.slice(idx + from.length);
			writeFileSync(target, m.join('\n'));
			const r = run();
			const verdict = r === 'fail' ? 'KILLED' : 'SURVIVED';
			results.push({ line: i + 1, from, to, verdict });
			console.log(`line ${i + 1} ${JSON.stringify(from)} -> ${JSON.stringify(to)}: ${verdict}`);
			idx = l.indexOf(from, idx + from.length);
		}
	}
}
writeFileSync(target, original);
writeFileSync(out, JSON.stringify(results, null, 1));
const k = results.filter((r) => r.verdict === 'KILLED').length, s = results.filter((r) => r.verdict === 'SURVIVED').length;
console.log(`mutants ${k + s}, killed ${k}, survived ${s}`);
