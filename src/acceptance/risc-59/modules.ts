// RISC-59 acceptance tests: the port's modules, found by path (import.meta.glob) as RISC-58's tests do, so a missing
// module or export fails its tests one by one with a plain message instead of breaking the type check. The shapes
// below are the contract the design sets (docs/cards/RISC-59.md, Plan, Design and the fresh read).
import type { Role, Sar, SarStatus } from '../../lib/core/models';

export type SubjectForm = { name: string; role: string; idNumber: string };

/** The old editor's form value (getRawValue): amount is null when the number field is empty. */
export interface SarForm {
	jurisdiction: Sar['jurisdiction'];
	amount: number | null;
	activityStart: string;
	activityEnd: string;
	typologies: string[];
	subjects: SubjectForm[];
	narrative: string;
}

export type HasRole = (...roles: Role[]) => boolean;

/** src/routes/(app)/sar/[id]/sar-editor.ts */
export interface SarEditorModule {
	MIN_NARRATIVE?: number;
	MAX_NARRATIVE?: number;
	NARRATIVE_PROMPTS?: readonly string[];
	FLOW?: readonly SarStatus[];
	SUBJECT_ROLES?: readonly string[];
	JURISDICTIONS?: readonly string[];
	TYPOLOGIES?: readonly string[];
	/** The old load(sar): the form value it resets to. */
	formFromSar?: (sar: Sar) => SarForm;
	/** The old addSubject's new row. */
	newSubject?: () => SubjectForm;
	/**
	 * The old form's validators as Angular runs them on an enabled form: path ('amount', 'activityStart',
	 * 'activityEnd', 'typologies', 'subjects.<i>.name', 'narrative') to its error code ('required', 'min',
	 * 'minlength', 'maxlength'), and 'dateRange' to 'dateRange' for the group's. A valid form gives {}.
	 */
	errors?: (form: SarForm) => Record<string, string>;
	/** form.invalid on an enabled form. */
	invalid?: (form: SarForm) => boolean;
	/** The old narrativeLength getter: the trimmed length. */
	narrativeLength?: (form: SarForm) => number;
	/** The old checklist getter; `disabled` is a read-only SAR's disabled form. */
	checklist?: (form: SarForm, disabled: boolean) => { label: string; ok: boolean }[];
	/** The old toggleTypology's new list. */
	toggleTypology?: (list: readonly string[], t: string) => string[];
	isEditable?: (sar: Sar | null, hasRole: HasRole) => boolean;
	isReviewer?: (hasRole: HasRole) => boolean;
	isPreparer?: (sar: Sar | null, userName: string | undefined) => boolean;
	flowIndex?: (sar: Sar | null) => number;
	/** A stepper step's class: 'is-done', 'is-current' or ''. */
	stepClass?: (i: number, flowIndex: number, status: SarStatus) => string;
	/** The record the old persist() sends to SarService.save. */
	sarFromForm?: (sar: Sar, form: SarForm) => Sar;
}

const editorModules = import.meta.glob('/src/routes/**/sar/*/sar-editor.ts');
export const EDITOR_PATH = '/src/routes/(app)/sar/[id]/sar-editor.ts';

export async function editor(): Promise<SarEditorModule> {
	const importer = editorModules[EDITOR_PATH];
	if (!importer) throw new Error(`${EDITOR_PATH} is missing (RISC-59 is not built yet)`);
	return (await importer()) as SarEditorModule;
}

export function need<T>(value: T | undefined, name: string): T {
	if (value === undefined) throw new Error(`${name} is not exported yet (RISC-59 is not built yet)`);
	return value;
}

/** A SAR as the mock back end serves it. */
export function sar(patch: Partial<Sar> = {}): Sar {
	return {
		id: 'SAR-00501',
		caseId: 'CS-02051',
		customerId: 'C10001',
		customerName: 'James Rossi',
		status: 'draft',
		jurisdiction: 'NCA (UK)',
		createdAt: '2026-11-02T09:00:00.000Z',
		updatedAt: '2026-11-03T10:30:00.000Z',
		amount: 125000.5,
		activityStart: '2026-09-01T00:00:00.000Z',
		activityEnd: '2026-10-15T00:00:00.000Z',
		typologies: ['Structuring / smurfing'],
		subjects: [{ name: 'James Rossi', role: 'Primary subject', idNumber: 'P-123' }],
		narrative: 'N'.repeat(240),
		preparedBy: 'Ivan Investigator',
		...patch
	};
}

/** A valid, complete form. */
export function form(patch: Partial<SarForm> = {}): SarForm {
	return {
		jurisdiction: 'FinCEN (US)',
		amount: 1500,
		activityStart: '2026-09-01',
		activityEnd: '2026-10-15',
		typologies: ['Structuring / smurfing'],
		subjects: [{ name: 'James Rossi', role: 'Primary subject', idNumber: '' }],
		narrative: 'N'.repeat(200),
		...patch
	};
}

/** A hasRole for one signed-in role, as AuthService.hasRole answers it. */
export const as =
	(role: Role | null): HasRole =>
	(...roles) =>
		role !== null && roles.includes(role);
