// The old CustomerProfileResolver (risc-lab cba2465, features/customers/customers.module.ts), RISC-30: the
// profile is loaded before the page shows; when it cannot be, the toast "Could not open customer" carries the
// error's message and the visit goes back to /customers. SvelteKit runs this again whenever the id changes, as
// runGuardsAndResolvers: 'always' did. The sign-in guard of the (app) layout runs first, as the old AuthGuard
// ran before the resolver, so a signed-out visit asks for sign-in and shows no toast.
import { redirect } from '@sveltejs/kit';
import { errorMessage } from '../../../../lib/core/http/api';
import type { CustomerProfile } from '../../../../lib/core/models';
import { customers } from '../../../../lib/core/services/customer';
import { toast } from '../../../../lib/core/services/toast.svelte';
import type { PageLoad } from './$types';

export const load: PageLoad = async (event) => {
	// `parent` is always given by SvelteKit; the optional call lets a unit test call the load on its own.
	await (event.parent as (() => Promise<unknown>) | undefined)?.();
	let profile: CustomerProfile;
	try {
		profile = await customers.profile(event.params.id);
	} catch (err) {
		toast.error('Could not open customer', errorMessage(err));
		redirect(307, '/customers');
	}
	return { profile };
};
