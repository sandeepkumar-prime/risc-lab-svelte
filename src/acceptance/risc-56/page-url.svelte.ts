// A stand-in for SvelteKit's `page` from `$app/state`, for RISC-56's page tests: `page.url` is the address the
// screening page reads its `name` and `country` from when it opens (as RISC-53's page-url.svelte.ts).
export const page = $state({ url: new URL('http://localhost/screening') });
