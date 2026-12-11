// The sign-in page's return address (RISC-11). The reference handed `returnUrl` to Angular's
// navigateByUrl, which read any text as a path on this site: "//evil.example" opened /evil.example,
// "cases" opened /cases, and nonsense opened the not-found page. A person ruled (RISC-Q35) that an
// odd or hostile address must not fall back silently to /dashboard, and that "/..//evil.example"
// must be rejected. So the address is turned into a path on this site, as the reference did, and
// never one that SvelteKit's goto or redirect could take off the site. Only no address at all
// means /dashboard.

export const DEFAULT_RETURN_URL = '/dashboard';

const ORIGIN = 'http://in-site.invalid';

export function safeReturnUrl(raw: string | null | undefined): string {
	if (!raw) return DEFAULT_RETURN_URL;
	// Spaces, control characters and backslashes are kept as text, not read by the browser:
	// it strips tabs and newlines and reads "\" as "/", which could make "//" (another host).
	let s = raw.replace(/[\u0000- \u007f\\]/g, (c) => encodeURIComponent(c));
	if (!s.startsWith('/')) s = '/' + s;
	// Runs of slashes in the path become one, as Angular's router read them ("//evil.example"
	// is /evil.example). Dot segments are then resolved; the slashes are collapsed again,
	// because "/..//x" and the like could leave "//" at the front.
	const split = s.search(/[?#]/);
	const path = split < 0 ? s : s.slice(0, split);
	const rest = split < 0 ? '' : s.slice(split);
	const url = new URL(path.replace(/\/{2,}/g, '/') + rest, ORIGIN);
	const out = url.pathname.replace(/\/{2,}/g, '/') + url.search + url.hash;
	if (url.origin !== ORIGIN || !out.startsWith('/') || out.startsWith('//')) return DEFAULT_RETURN_URL;
	return out;
}
