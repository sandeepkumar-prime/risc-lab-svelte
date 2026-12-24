/**
 * Whether two query strings are the same address, as the old Router judged it: the same parameters, decoded, in the same
 * order. The browser stores an apostrophe as %27 where the app writes ', so the text alone does not tell.
 */
export function sameSearch(a: string, b: string): boolean {
	return new URLSearchParams(a).toString() === new URLSearchParams(b).toString();
}
