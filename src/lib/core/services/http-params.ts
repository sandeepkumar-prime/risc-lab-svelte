// The reference's core/services/http-params.ts (toParams), ported for RISC-24. The old helper built
// Angular HttpParams; the request layer here takes a URL string, so this returns the query string.
// Rules kept: undefined, null and '' are left out; arrays are joined with ','; everything else is String().

export type QueryValue = string | number | boolean | null | undefined | readonly (string | number | boolean)[];

/** '' when nothing is left, else '?k=v&...' in the order given, encoded by URLSearchParams. */
export function toQuery(query: Record<string, unknown>): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value === undefined || value === null || value === '') continue;
		params.append(key, Array.isArray(value) ? value.join(',') : String(value));
	}
	const text = params.toString();
	return text ? `?${text}` : '';
}
