// The root address goes to the dashboard, as the reference's `{ path: '', redirectTo: 'dashboard' }`
// does (app-routing.module.ts). Signed out, the (app) sign-in guard then sends the visit on to /login.
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	redirect(307, '/dashboard');
};
