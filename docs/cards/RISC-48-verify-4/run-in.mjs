// node run-in.mjs <cwd> <cmd> [args...] : run a command in a folder, print the tail of its output and the exit code.
import { spawnSync } from 'node:child_process';
const [cwd, cmd, ...args] = process.argv.slice(2);
const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 1200000, env: { ...process.env, CI: '1' } });
const out = (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*m/g, '').split('\n');
console.log(out.filter((l) => /✓|✘|✔|✖|passed|failed|ok \d|not ok|Error/.test(l)).slice(-40).join('\n'));
console.log('exit', r.status);
