// The old screening search's rules (risc-lab cba2465, features/screening): screening-decision.ts (decisionPrompt),
// hit-list.component.ts (band), and screening-search.component.{ts,html} (the lists, the defaults, the example
// names, the list toggle, the screen guard, the name field's error, the results line, the banner and the toast),
// as plain functions for the page. RISC-56 AC3 compares each with the old lines.
import type { ScreeningRequest, ScreeningRun, WatchlistEntry, WatchlistSource } from '../../../lib/core/models';
import type { ConfirmOptions } from '../../../lib/core/services/confirm.svelte';
import { formatDate } from '../../../lib/format';

export const ALL_SOURCES: WatchlistSource[] = ['OFAC SDN', 'UN Consolidated', 'EU Sanctions', 'UK HMT', 'PEP'];

export const DEFAULT_REQUEST: ScreeningRequest = { name: '', country: '', type: '', threshold: 85, sources: [...ALL_SOURCES] };

const LABELS: Record<string, string> = { cleared: 'Clear as no match', true_match: 'Confirm true match', escalated: 'Escalate for review' };

/** Confirmation prompt for a screening decision. Clearing or confirming a match always needs a rationale. */
export function decisionPrompt(run: Pick<ScreeningRun, 'query'>, decision: ScreeningRun['decision']): ConfirmOptions {
	return {
		title: LABELS[decision],
		message:
			decision === 'cleared'
				? `Record that “${run.query}” is not the listed party. Your rationale is kept in the audit trail.`
				: `Record “${run.query}” as ${decision === 'true_match' ? 'a confirmed match. Related accounts should be frozen per sanctions policy.' : 'requiring compliance officer review.'}`,
		confirmLabel: LABELS[decision],
		commentLabel: 'Rationale',
		commentRequired: decision !== 'escalated',
		danger: decision === 'true_match'
	};
}

/** The hit list's score band: strong 95+, possible 90+, else weak. */
export function band(score: number): 'strong' | 'possible' | 'weak' {
	return score >= 95 ? 'strong' : score >= 90 ? 'possible' : 'weak';
}

/** The "Try:" chips: deliberately imperfect variants of listed names, to show fuzzy matching. */
export function examples(items: WatchlistEntry[]): string[] {
	const people = items.filter((e) => e.type === 'individual');
	const entity = items.find((e) => e.type === 'entity');
	const [a, b, c] = people;
	return [
		a && a.name.split(' ').reverse().join(' '),
		b && b.name.replace(/(\w)(\w)(\w*)$/, '$1$3'),
		c && c.name.normalize('NFD').toUpperCase(),
		entity?.name
	].filter((x): x is string => !!x);
}

export function toggleSource(sources: WatchlistSource[], s: WatchlistSource): WatchlistSource[] {
	return sources.includes(s) ? sources.filter((x) => x !== s) : [...sources, s];
}

/** The name field's old validators: required, then minlength 2. */
export function nameInvalid(name: string): boolean {
	return name === '' || name.length < 2;
}

/** screen()'s guard: a valid name of at least 2 characters once trimmed, and at least one list. */
export function canScreen(model: Pick<ScreeningRequest, 'name' | 'sources'>): boolean {
	return !(nameInvalid(model.name) || model.name.trim().length < 2 || !model.sources.length);
}

export function resultsLine(run: ScreeningRun): string {
	return `${run.id} · ${run.hitCount} potential match${run.hitCount === 1 ? '' : 'es'} · top score ${run.topScore || '—'} · ${formatDate(run.at, 'MMM d, HH:mm')}`;
}

export function bannerKind(run: Pick<ScreeningRun, 'topScore' | 'hitCount'>): 'danger' | 'warning' | 'success' {
	return run.topScore >= 95 ? 'danger' : run.hitCount ? 'warning' : 'success';
}

/** The banner's lines, each shown under its own old condition. */
export function bannerTexts(run: Pick<ScreeningRun, 'topScore' | 'hitCount'>, threshold: number): string[] {
	const out: string[] = [];
	if (run.topScore >= 95) out.push('Strong potential match. Do not proceed with the transaction or relationship until reviewed.');
	if (run.hitCount && run.topScore < 95) out.push('Possible matches found. Compare identifiers (date of birth, country, aliases) before deciding.');
	if (!run.hitCount) out.push(`No matches above ${threshold}%. Screening has been recorded as cleared.`);
	return out;
}

export function decisionToast(run: Pick<ScreeningRun, 'id'>, updated: Pick<ScreeningRun, 'decision'>): { title: string; message: string } {
	return { title: 'Decision recorded', message: `${run.id}: ${updated.decision.replace('_', ' ')}` };
}
