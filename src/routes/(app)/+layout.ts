// The sign-in guard for every page of the app (the reference's AuthGuard on the shell route, RISC-11):
// a visit without a live session is sent to /login with the path and query as returnUrl.
// The load reads url.pathname and url.search, so SvelteKit runs it again on every navigation.
import { redirect } from '@sveltejs/kit';
import { auth } from '../../lib/core/services/auth.svelte';
import type { LayoutLoad } from './$types';

export const ssr = false;

export const load: LayoutLoad = ({ url }) => {
	if (auth.isAuthenticated) return;
	const query = new URLSearchParams({ returnUrl: url.pathname + url.search });
	redirect(307, `/login?${query}`);
};
