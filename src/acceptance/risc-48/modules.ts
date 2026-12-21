// RISC-48 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-47's tests do, so a missing
// module or export fails its tests one by one with a plain message instead of breaking the type check. The shapes
// below are the contract the design (docs/cards/RISC-48.md, Plan) sets.
import type { CaseDocument, CaseStatus, Role } from '../../lib/core/models';

export interface ApiModule {
	api: {
		get<T = unknown>(url: string, options?: { signal?: AbortSignal }): Promise<T>;
		post<T = unknown>(url: string, body?: unknown): Promise<T>;
		patch<T = unknown>(url: string, body?: unknown): Promise<T>;
		put<T = unknown>(url: string, body?: unknown): Promise<T>;
		delete<T = unknown>(url: string): Promise<T>;
	};
	mockDb: {
		settings: { minLatency: number; maxLatency: number; failureRate: number; persist: boolean };
		reset(): void;
	};
}

export interface AuthModule {
	auth: { login(email: string, password: string): Promise<unknown>; logout(redirect?: boolean): void };
}

/** The old CaseService's writes (case.service.ts update, transition, addNote, uploadDocument, deleteDocument). */
export interface CasesModule {
	cases?: {
		update?(id: string, patch: { priority?: string; summary?: string; title?: string; assigneeId?: string | null }): Promise<unknown>;
		transition?(id: string, to: CaseStatus, comment?: string): Promise<unknown>;
		addNote?(id: string, text: string): Promise<unknown>;
		uploadDocument?(id: string, file: { name: string; size: number }): Promise<unknown>;
		deleteDocument?(id: string, docId: string): Promise<unknown>;
	};
}

/** The old SarService's createFromCase (compliance.service.ts). */
export interface SarsModule {
	sars?: { createFromCase?(caseId: string): Promise<unknown> };
}

export type Transition = { to: CaseStatus; label: string; roles?: Role[]; requiresComment?: boolean };
export type ConfirmOptions = {
	title: string;
	message: string;
	confirmLabel?: string;
	danger?: boolean;
	commentLabel?: string;
	commentRequired?: boolean;
};

/** The old component's write rules, as pure functions beside the page (case-detail.ts). */
export interface CaseDetailRulesModule {
	MAX_UPLOAD?: number;
	transitionConfirm?: (caseId: string, t: Transition) => ConfirmOptions;
	removeConfirm?: (caseId: string, doc: Pick<CaseDocument, 'name'>) => ConfirmOptions;
	tooLarge?: (file: { name: string; size: number }) => { title: string; message: string } | null;
}

export interface WorkflowModule {
	CASE_TRANSITIONS: Record<CaseStatus, Transition[]>;
}

export const API_PATH = '/src/lib/core/http/api.ts';
export const AUTH_PATH = '/src/lib/core/services/auth.svelte.ts';
export const CASES_PATH = '/src/lib/core/services/cases.ts';
export const SARS_PATH = '/src/lib/core/services/sars.ts';
export const RULES_PATH = '/src/routes/(app)/cases/[id]/case-detail.ts';
export const WORKFLOW_PATH = '/src/lib/core/reference.ts';

const modules = import.meta.glob(['/src/lib/core/http/*.ts', '/src/lib/core/services/*.ts', '/src/lib/core/reference.ts', '/src/routes/**/cases/*/case-detail.ts']);

export async function load<T>(path: string): Promise<T> {
	const importer = modules[path];
	if (!importer) throw new Error(`${path} is missing (the RISC-48 port is not built yet)`);
	return (await importer()) as T;
}

/** Fails with a plain message when a value the design names is not exported yet. */
export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-48 is not built yet)`);
	return value;
}

export const DEMO_PASSWORD = 'demo123';
export const SESSION_KEY = 'riskguard.session';
export const USERS = {
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo',
	compliance_officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo'
} as const;
