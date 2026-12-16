// A signed-in user opening /login is sent on to the return address (the reference's
// LoginComponent.ngOnInit, RISC-11).
import { redirect } from '@sveltejs/kit';
import { safeReturnUrl } from '../../lib/core/guards/return-url';
import { auth } from '../../lib/core/services/auth.svelte';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const returnUrl = safeReturnUrl(url.searchParams.get('returnUrl'));
	if (auth.isAuthenticated) redirect(307, returnUrl);
	return { returnUrl, expired: url.searchParams.has('expired') };
};
