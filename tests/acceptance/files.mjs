// Helpers for the RISC-7 acceptance checks. They read the repository's own files,
// need no installed packages, and run on any Node from 20 on (`node --test`).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function path(relative) {
	return join(root, relative);
}

export function exists(relative) {
	return existsSync(path(relative));
}

export function text(relative) {
	return readFileSync(path(relative), 'utf8');
}

// JSON with comments, as TypeScript reads tsconfig files.
export function jsonc(relative) {
	const source = text(relative)
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/^\s*\/\/.*$/gm, '')
		.replace(/,(\s*[}\]])/g, '$1');
	return JSON.parse(source);
}

export function packageJson() {
	return JSON.parse(text('package.json'));
}

// The major version a dependency range starts from: "^3.2.0" -> 3.
export function major(range) {
	const match = /(\d+)/.exec(range ?? '');
	return match ? Number(match[1]) : NaN;
}
