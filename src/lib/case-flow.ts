// The old workflow stepper's steps and its `current` (risc-lab cba2465, features/cases/workflow-stepper.component.ts),
// RISC-47: one copy, used by WorkflowStepper.svelte and re-exported by the case detail page's rules
// (src/routes/(app)/cases/[id]/case-detail.ts), where AC4 checks it against the old app over every seeded case.
import type { CaseStatus } from './core/models';

/** The old stepper's five steps, in order; "closed" is drawn after them as a step of its own. */
export const FLOW: CaseStatus[] = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed'];

/** The old stepper's `current`: for a closed case, the step after the furthest one reached. */
export function stepIndex(status: CaseStatus, furthest: CaseStatus): number {
	if (status === 'closed') return FLOW.indexOf(furthest) + 1;
	return FLOW.indexOf(status);
}
