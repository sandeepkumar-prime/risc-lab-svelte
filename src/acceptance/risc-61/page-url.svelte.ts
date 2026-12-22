// A stand-in for SvelteKit's `page` from `$app/state`, for RISC-61's page tests: `page.url` is the address the admin
// area's layout marks its active tab from (as RISC-56's page-url.svelte.ts).
export const page = $state({ url: new URL('http://localhost/admin') });
