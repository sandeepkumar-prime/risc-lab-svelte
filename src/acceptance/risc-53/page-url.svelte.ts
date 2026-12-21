// A reactive stand-in for SvelteKit's `page` from `$app/state`, for RISC-53's page tests: setting `page.url`
// changes the query string the transactions page reads, as a navigation would, so its load runs again.
export const page = $state({ url: new URL('http://localhost/transactions') });
