// The session, ported from the reference's core/services/auth.service.ts (RISC-11). The rxjs
// BehaviorSubject becomes a $state field; the storage key and format (`riskguard.session`: token,
// user, expiresAt) and the expiry rule are kept, because the reference's e2e specs read and write
// them. Angular's Router becomes SvelteKit's goto.
import { goto } from '$app/navigation';
import { api } from '../http/api';
import type { AuthSession, Role, User } from '../models';

const SESSION_KEY = 'riskguard.session';

export class AuthService {
	#session = $state<AuthSession | null>(null);

	constructor() {
		this.#session = restore();
	}

	get session(): AuthSession | null {
		return this.#session;
	}

	get token(): string | null {
		return this.#session?.token ?? null;
	}

	get user(): User | null {
		return this.#session?.user ?? null;
	}

	get isAuthenticated(): boolean {
		const s = this.#session;
		return !!s && Date.parse(s.expiresAt) > Date.now();
	}

	hasRole(...roles: Role[]): boolean {
		return !!this.user && roles.includes(this.user.role);
	}

	async login(email: string, password: string): Promise<AuthSession> {
		const session = await api.post<AuthSession>('/api/auth/login', { email, password });
		this.setSession(session);
		return session;
	}

	logout(redirect = true): void {
		if (this.token) api.post('/api/auth/logout', {}).catch(() => undefined);
		this.setSession(null);
		if (redirect) void goto('/login');
	}

	/** Called when the server rejects the token (e.g. the account was deactivated). */
	expire(returnUrl: string): void {
		this.setSession(null);
		const query = new URLSearchParams({ returnUrl, expired: '1' });
		void goto(`/login?${query}`);
	}

	refreshProfile(): void {
		api.get<User>('/api/auth/me').then(
			(user) => {
				const s = this.#session;
				if (s && user) this.setSession({ ...s, user });
			},
			() => undefined
		);
	}

	private setSession(session: AuthSession | null): void {
		if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
		else localStorage.removeItem(SESSION_KEY);
		this.#session = session;
	}
}

function restore(): AuthSession | null {
	try {
		const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as AuthSession | null;
		return s && Date.parse(s.expiresAt) > Date.now() ? s : null;
	} catch {
		return null;
	}
}

/** The app's one session. */
export const auth = new AuthService();
