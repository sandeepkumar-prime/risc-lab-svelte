// Loader for the side-by-side harness: transpiles .ts with TypeScript (from the card's worktree),
// resolves extensionless imports, and maps @angular/* to the stubs.
import { register } from 'node:module';
register('./hooks.mjs', import.meta.url);
