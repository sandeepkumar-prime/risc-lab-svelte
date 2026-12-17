// RISC-28 AC5: has-role shows its content only to a signed-in user whose role is listed, else the alternative
// content when one is given, and follows sign-in and sign-out without a reload. The old *appHasRole directive
// (risc-lab cba2465, shared/directives/directives.ts lines 6-26) drew no element of its own, only the template
// or the else template; the new component takes them as the `children` and `fallback` snippets.
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, type Component } from 'svelte';
import { html, tags } from '../../test-helpers/ui';
import { ADMIN, ANALYST, API_PATH, AUTH_PATH, DEMO_PASSWORD, HAS_ROLE_PATH, SESSION_KEY, component, load, type ApiModule, type AuthModule } from './modules';

let HasRole: Component<any>;
let a: ApiModule;
let m: AuthModule;

const content = () => html('<span class="allowed">Approve</span>');
const fallback = () => html('<span class="denied">Read only</span>');

/** What the component drew in its container: the root elements' tags and classes. */
function drawn(container: HTMLElement) {
	return { tags: tags(container), classes: Array.from(container.children, (c) => c.className) };
}

async function signIn(email: string) {
	await m.auth.login(email, DEMO_PASSWORD);
	flushSync();
}

function signOut() {
	m.auth.logout(false);
	flushSync();
}

beforeAll(async () => {
	HasRole = await component(HAS_ROLE_PATH);
	a = await load<ApiModule>(API_PATH);
	m = await load<AuthModule>(AUTH_PATH);
});

beforeEach(() => {
	a.mockDb.settings = { minLatency: 0, maxLatency: 0, failureRate: 0, persist: false };
	a.mockDb.reset();
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

afterEach(() => {
	m.auth.logout(false);
	localStorage.removeItem(SESSION_KEY);
});

describe('AC5 HasRole', () => {
	it('AC5 signed out: nothing, or the alternative content when given', async () => {
		const plain = await render(HasRole, { roles: ['analyst'], children: content() });
		expect(drawn(plain.container)).toEqual({ tags: [], classes: [] });
		const withElse = await render(HasRole, { roles: ['analyst'], children: content(), fallback: fallback() });
		expect(drawn(withElse.container)).toEqual({ tags: ['span'], classes: ['denied'] });
	});

	it('AC5 a signed-in user whose role is listed sees the content, with no element around it', async () => {
		await signIn(ANALYST);
		const { container } = await render(HasRole, { roles: ['investigator', 'analyst'], children: content(), fallback: fallback() });
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['allowed'] });
	});

	it('AC5 a signed-in user whose role is not listed sees the alternative, or nothing', async () => {
		await signIn(ANALYST);
		const withElse = await render(HasRole, { roles: ['admin', 'compliance_officer'], children: content(), fallback: fallback() });
		expect(drawn(withElse.container)).toEqual({ tags: ['span'], classes: ['denied'] });
		const plain = await render(HasRole, { roles: ['admin', 'compliance_officer'], children: content() });
		expect(drawn(plain.container)).toEqual({ tags: [], classes: [] });
	});

	it('AC5 an empty role list shows the content to nobody', async () => {
		await signIn(ADMIN);
		const { container } = await render(HasRole, { roles: [], children: content(), fallback: fallback() });
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['denied'] });
	});

	it('AC5 follows sign-in, sign-out and a change of user without a reload', async () => {
		const { container } = await render(HasRole, { roles: ['admin'], children: content(), fallback: fallback() });
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['denied'] });
		await signIn(ADMIN);
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['allowed'] });
		signOut();
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['denied'] });
		await signIn(ANALYST);
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['denied'] });
		signOut();
		await signIn(ADMIN);
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['allowed'] });
	});

	it('AC5 without an alternative, the content comes and goes with sign-in and sign-out', async () => {
		const { container } = await render(HasRole, { roles: ['analyst'], children: content() });
		expect(drawn(container)).toEqual({ tags: [], classes: [] });
		await signIn(ANALYST);
		expect(drawn(container)).toEqual({ tags: ['span'], classes: ['allowed'] });
		signOut();
		expect(drawn(container)).toEqual({ tags: [], classes: [] });
	});
});
