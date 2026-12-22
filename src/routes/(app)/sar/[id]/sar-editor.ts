// The SAR filing editor's rules, ported from the reference's features/sar/sar-editor.component.ts (risc-lab cba2465)
// for RISC-59. Pure: no Svelte, no $app. The old reactive form becomes a plain value (SarForm), and Angular 15's
// validators become `errors`, which gives what they gave: required, min, minLength and maxLength skip an empty value
// (only required reports it), lengths are raw, and the group's dateRange compares the two date strings. A disabled
// form (a read-only SAR) has no errors and its controls are not valid, which the checklist keeps.
import type { Role, Sar, SarStatus } from '../../../../lib/core/models';
import { TYPOLOGIES as REFERENCE_TYPOLOGIES } from '../../../../lib/core/reference';
import { JURISDICTIONS as LIST_JURISDICTIONS } from '../sar-list';

export const MIN_NARRATIVE = 200;
export const MAX_NARRATIVE = 8000;

export const NARRATIVE_PROMPTS: readonly string[] = [
	'Who is conducting the suspicious activity?',
	'What instruments or mechanisms were used?',
	'When did the activity take place?',
	'Where did it occur (accounts, branches, countries)?',
	'Why is the activity suspicious compared to the expected profile?',
	'How was the activity conducted (pattern, sequence)?'
];

export const FLOW: readonly SarStatus[] = ['draft', 'in_review', 'approved', 'filed'];

/** The template's role options, in order. */
export const SUBJECT_ROLES: readonly string[] = ['Primary subject', 'Associated party', 'Beneficial owner', 'Counterparty', 'Signatory'];

export const JURISDICTIONS: readonly Sar['jurisdiction'][] = LIST_JURISDICTIONS;
export const TYPOLOGIES: readonly string[] = REFERENCE_TYPOLOGIES;

export type SubjectForm = { name: string; role: string; idNumber: string };

export interface SarForm {
	jurisdiction: Sar['jurisdiction'];
	/** null when the number field is empty, as Angular's number accessor gives. */
	amount: number | null;
	activityStart: string;
	activityEnd: string;
	typologies: string[];
	subjects: SubjectForm[];
	narrative: string;
}

export type HasRole = (...roles: Role[]) => boolean;

/** The old subjectGroup's value. */
function subjectForm(s: Partial<Sar['subjects'][number]> = {}): SubjectForm {
	return { name: s.name ?? '', role: s.role ?? 'Primary subject', idNumber: s.idNumber ?? '' };
}

/** The old load(sar): the value the form is reset to. */
export function formFromSar(sar: Sar): SarForm {
	return {
		jurisdiction: sar.jurisdiction,
		amount: sar.amount,
		activityStart: sar.activityStart.slice(0, 10),
		activityEnd: sar.activityEnd.slice(0, 10),
		typologies: [...sar.typologies],
		subjects: sar.subjects.map((s) => subjectForm(s)),
		narrative: sar.narrative
	};
}

/** The old addSubject's new row. */
export function newSubject(): SubjectForm {
	return subjectForm({ name: '', role: 'Associated party' });
}

/** Angular's isEmptyInputValue, for the values it meets here: a number or null, and strings. */
const empty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.length === 0);

/** Validators.required, then minLength / maxLength, which skip an empty value. */
function textError(value: string, min?: number, max?: number): string | undefined {
	if (empty(value)) return 'required';
	if (min !== undefined && value.length < min) return 'minlength';
	if (max !== undefined && value.length > max) return 'maxlength';
	return undefined;
}

/** The old dateRangeValidator. */
function dateRange(form: SarForm): boolean {
	return !!form.activityStart && !!form.activityEnd && form.activityEnd < form.activityStart;
}

/** The old amount control's validity: required, then min(0.01) on parseFloat (NaN passes). */
function amountError(amount: number | null): string | undefined {
	if (empty(amount)) return 'required';
	// Angular's `!isNaN(value) && value < min`: NaN is never below 0.01, so it passes.
	return parseFloat(String(amount)) < 0.01 ? 'min' : undefined;
}

const nameError = (name: string) => textError(name, 2);

/** The enabled form's errors: path to error code, and 'dateRange' for the group's. */
export function errors(form: SarForm): Record<string, string> {
	const out: Record<string, string> = {};
	const set = (path: string, code: string | undefined) => {
		if (code) out[path] = code;
	};
	set('amount', amountError(form.amount));
	set('activityStart', empty(form.activityStart) ? 'required' : undefined);
	set('activityEnd', empty(form.activityEnd) ? 'required' : undefined);
	set('typologies', form.typologies.length ? undefined : 'required');
	form.subjects.forEach((s, i) => set(`subjects.${i}.name`, nameError(s.name)));
	set('narrative', textError(form.narrative, MIN_NARRATIVE, MAX_NARRATIVE));
	if (dateRange(form)) out['dateRange'] = 'dateRange';
	return out;
}

/** form.invalid on an enabled form. */
export function invalid(form: SarForm): boolean {
	return Object.keys(errors(form)).length > 0;
}

/** The counter and the checklist count the trimmed text; validation does not. */
export function narrativeLength(form: SarForm): number {
	return form.narrative.trim().length;
}

/** The old checklist getter. A disabled control is not valid, so a read-only SAR never ticks the first or third. */
export function checklist(form: SarForm, disabled: boolean): { label: string; ok: boolean }[] {
	const amountValid = !disabled && !amountError(form.amount);
	const subjectsValid = !disabled && form.subjects.every((s) => !nameError(s.name));
	return [
		{ label: 'Activity period and amount', ok: amountValid && !!form.activityStart && !!form.activityEnd && !dateRange(form) },
		{ label: 'At least one typology', ok: form.typologies.length > 0 },
		{ label: 'Subject details', ok: subjectsValid && form.subjects.length > 0 },
		{ label: `Narrative ≥ ${MIN_NARRATIVE} characters`, ok: narrativeLength(form) >= MIN_NARRATIVE }
	];
}

/** The old toggleTypology: through a Set, so duplicates go; remove `t`, or add it at the end. */
export function toggleTypology(list: readonly string[], t: string): string[] {
	const set = new Set(list);
	if (set.has(t)) set.delete(t);
	else set.add(t);
	return [...set];
}

export function isEditable(sar: Sar | null, hasRole: HasRole): boolean {
	return !!sar && (sar.status === 'draft' || sar.status === 'rejected') && hasRole('investigator', 'compliance_officer', 'admin');
}

export function isReviewer(hasRole: HasRole): boolean {
	return hasRole('compliance_officer', 'admin');
}

/** `this.sar?.preparedBy === this.auth.user?.name`, kept as it was. */
export function isPreparer(sar: Sar | null, userName: string | undefined): boolean {
	return sar?.preparedBy === userName;
}

export function flowIndex(sar: Sar | null): number {
	if (!sar) return 0;
	return sar.status === 'rejected' ? 0 : FLOW.indexOf(sar.status);
}

export function stepClass(i: number, index: number, status: SarStatus): string {
	if (i < index || status === 'filed') return 'is-done';
	return i === index ? 'is-current' : '';
}

/** The record the old persist() sends to SarService.save. An empty or bad date throws RangeError, as it did. */
export function sarFromForm(sar: Sar, form: SarForm): Sar {
	return {
		...sar,
		...form,
		subjects: form.subjects.map((s) => ({ ...s })),
		typologies: [...form.typologies],
		amount: Number(form.amount),
		activityStart: new Date(form.activityStart).toISOString(),
		activityEnd: new Date(form.activityEnd).toISOString()
	};
}
