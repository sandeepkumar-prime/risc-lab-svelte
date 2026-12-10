// The sign-in page's return address (RISC-11). The reference handed `returnUrl` to Angular's
// navigateByUrl, which only ever navigates inside the app. SvelteKit's goto and redirect can leave
// it, so anything that is not a path on this site falls back to /dashboard.

export const DEFAULT_RETURN_URL = '/dashboard';

export function safeReturnUrl(raw: string | null | undefined): string {
	if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return DEFAULT_RETURN_URL;
	// Reject control characters, which browsers strip before parsing ("/\t/evil.example").
	if (/[\u0000-\u001f\u007f]/.test(raw)) return DEFAULT_RETURN_URL;
	return raw;
}
