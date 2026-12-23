// The app's door into the reference code that RISC-8 ported unchanged (src/lib/core/mock and utils).
// Those files import types without `import type`, as Angular allowed. `npm run check` checks them
// with their own tsconfig (verbatimModuleSyntax off), but svelte-check on the root config reports
// every file a page pulls in, under SvelteKit's verbatimModuleSyntax, and the files cannot change
// (their hashes are pinned by RISC-8's acceptance tests). So pages and app modules reach them through
// this file: Vite's eager glob imports them as plain static imports, the type checker does not
// follow a glob, and the shapes below say what the app uses. The reference files' own types are
// checked by `tsc -p src/lib/core/tsconfig.json`. (RISC-11; docs/cards/RISC-11.md, Build.)
import type { AlertStatus, CaseStatus, Country, CustomerType, RiskFactor, RiskLevel, Role, SarStatus, Segment, User } from './models';

/** The mock back end's error: an HTTP status and a message. */
export interface ApiErrorLike extends Error {
	status: number;
}

export interface MockSettings {
	minLatency: number;
	maxLatency: number;
	failureRate: number;
	persist: boolean;
}

/** The demo data the mock back end holds: the system page reads its seed line and the nine counts (RISC-62). */
export type MockDbState = {
	version: number;
	seededAt: string;
	users: User[];
	customers: unknown[];
	transactions: unknown[];
	alerts: unknown[];
	cases: unknown[];
	sars: unknown[];
	watchlist: unknown[];
	screenings: unknown[];
	audit: unknown[];
} & Record<string, unknown>;

/** The in-browser database behind the mock back end. */
export interface MockDb {
	settings: MockSettings;
	state: MockDbState;
	reset(): void;
	updateSettings(patch: Partial<MockSettings>): void;
	flush(): void;
}

export interface MockApiLike {
	handle(
		method: string,
		path: string,
		query: URLSearchParams,
		body: unknown,
		token: string | null
	): { status: number; body: unknown };
}

interface MockApiModule {
	ApiError: abstract new (status: number, message: string) => ApiErrorLike;
	MockApi: new (db: MockDb) => MockApiLike;
}
interface MockDbModule {
	MockDbService: new () => MockDb;
}
interface ReferenceDataModule {
	COUNTRIES: Country[];
	INDUSTRIES: string[];
	OCCUPATIONS: string[];
	TYPOLOGIES: string[];
}
/** calculateRisk's input (utils/risk-scoring.ts, RiskInput). */
export interface RiskInput {
	type: CustomerType;
	segment: Segment;
	country: string;
	industry: string;
	pep: boolean;
	sanctionsHit: boolean;
	adverseMedia: boolean;
	expectedMonthlyVolume: number;
	cashIntensive?: boolean;
}
export interface RiskResult {
	score: number;
	level: RiskLevel;
	factors: RiskFactor[];
}
/** The FX rates the reference-data service gives (services/reference-data.ts, FxRates). */
export interface FxRates {
	base: string;
	rates: Record<string, number>;
	updatedAt: string;
	source: 'live' | 'fallback';
}
interface ReferenceDataServiceModule {
	// users: the alert queue's assignee lists (RISC-16); fx: the customer profile's accounts in USD (RISC-30).
	referenceData: { countries(): Promise<Country[]>; users(): Promise<User[]>; fx(): Promise<FxRates> };
}
interface RiskScoringModule {
	calculateRisk(input: RiskInput): RiskResult;
	HIGH_RISK_COUNTRIES: string[];
}
interface SeedModule {
	DEMO_PASSWORD: string;
}
interface WorkflowModule {
	ROLE_LABEL: Record<Role, string>;
	ALERT_STATUS_LABEL: Record<AlertStatus, string>;
	CASE_STATUS_LABEL: Record<CaseStatus, string>;
	SAR_STATUS_LABEL: Record<SarStatus, string>;
	SCENARIO_LABEL: Record<string, string>;
	// The case workflow's transitions and their role check (RISC-47, the case detail page).
	CASE_TRANSITIONS: Record<CaseStatus, CaseTransition[]>;
	canTransition(t: CaseTransition, role: Role): boolean;
}
/** The old CaseTransition (utils/workflow.ts). */
export interface CaseTransition {
	to: CaseStatus;
	label: string;
	roles?: Role[];
	requiresComment?: boolean;
}

const modules = import.meta.glob(['./mock/mock-api.ts', './mock/mock-db.service.ts', './mock/seed.ts', './mock/reference-data.ts', './utils/workflow.ts', './utils/risk-scoring.ts', './services/reference-data.ts'], {
	eager: true
});

function get<T>(path: string): T {
	const m = modules[path];
	if (!m) throw new Error(`${path} is missing`);
	return m as T;
}

const mockApi = get<MockApiModule>('./mock/mock-api.ts');
/** The old app's bundled country list (RISC-28: the countryName function). */
const referenceDataModule = get<ReferenceDataModule>('./mock/reference-data.ts');
export const COUNTRIES = referenceDataModule.COUNTRIES;
/** The old onboarding wizard's industry and occupation lists (RISC-13). */
export const INDUSTRIES = referenceDataModule.INDUSTRIES;
export const OCCUPATIONS = referenceDataModule.OCCUPATIONS;
export const TYPOLOGIES = referenceDataModule.TYPOLOGIES;
/** The old risk scoring, which the onboarding wizard's preliminary risk panel runs as the form changes (RISC-13). */
export const calculateRisk = get<RiskScoringModule>('./utils/risk-scoring.ts').calculateRisk;
/** The old FATF high-risk and sanctioned country list, which the transaction explorer marks (RISC-53). */
export const HIGH_RISK_COUNTRIES = get<RiskScoringModule>('./utils/risk-scoring.ts').HIGH_RISK_COUNTRIES;
/** The app's one reference-data service (RISC-12): the onboarding wizard's country list (RISC-13). */
export const referenceData = get<ReferenceDataServiceModule>('./services/reference-data.ts').referenceData;

export const ApiError = mockApi.ApiError;
export const MockApi = mockApi.MockApi;
export const MockDbService = get<MockDbModule>('./mock/mock-db.service.ts').MockDbService;
export const DEMO_PASSWORD = get<SeedModule>('./mock/seed.ts').DEMO_PASSWORD;
const workflow = get<WorkflowModule>('./utils/workflow.ts');
export const ROLE_LABEL = workflow.ROLE_LABEL;
export const ALERT_STATUS_LABEL = workflow.ALERT_STATUS_LABEL;
export const CASE_STATUS_LABEL = workflow.CASE_STATUS_LABEL;
export const SAR_STATUS_LABEL = workflow.SAR_STATUS_LABEL;
export const SCENARIO_LABEL = workflow.SCENARIO_LABEL;
export const CASE_TRANSITIONS = workflow.CASE_TRANSITIONS;
export const canTransition = workflow.canTransition;
