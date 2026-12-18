// RISC-47, after blind review: the stepper as drawn. For every seeded case, the steps the old stepper ticked and
// marked current (its `current`, recorded from the old code in AC4-case-detail-golden.json) are the ones ticked and
// marked here, with the old labels, and a locked "Closed" step follows them for a closed case only. In Chromium.
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import golden from '../../acceptance/risc-47/AC4-case-detail-golden.json';
import type { CaseStatus } from '../core/models';
import { CASE_STATUS_LABEL } from '../core/reference';
import { classes, iconOf, text } from '../../test-helpers/ui';
import WorkflowStepper from './WorkflowStepper.svelte';

const FLOW = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed'] as const;

function steps(container: HTMLElement): HTMLLIElement[] {
	return Array.from(container.querySelectorAll('app-workflow-stepper > ol > li'));
}

describe('WorkflowStepper draws the old steps for every seeded case', () => {
	it.each(golden.cases.map((c) => [c.id, c] as const))('%s: done and current steps as the old stepper', async (_id, c) => {
		const status = c.input.status as CaseStatus;
		const { container } = await render(WorkflowStepper, { status, reached: c.reached as CaseStatus });
		const ol = container.querySelector('app-workflow-stepper > ol');
		expect(classes(ol)).toEqual(status === 'closed' ? ['stepper', 'stepper--closed'] : ['stepper']);

		const all = steps(container);
		expect(all).toHaveLength(status === 'closed' ? 6 : 5);
		FLOW.forEach((s, i) => {
			const li = all[i]!;
			const want = ['stepper__step'];
			if (i < c.stepIndex) want.push('is-done');
			if (i === c.stepIndex) want.push('is-current');
			expect(classes(li), `${s} classes`).toEqual(want.sort());
			const dot = li.querySelector('.stepper__dot');
			if (i < c.stepIndex) expect(iconOf(dot?.querySelector('app-icon')).name, `${s} tick`).toBe('check');
			else expect(text(dot), `${s} number`).toBe(String(i + 1));
			expect(text(li.querySelector('.stepper__label'))).toBe(CASE_STATUS_LABEL[s]);
		});
		if (status === 'closed') {
			const last = all[5]!;
			expect(classes(last)).toEqual(['stepper__step', 'stepper__step--closed']);
			expect(iconOf(last.querySelector('.stepper__dot app-icon')).name).toBe('lock');
			expect(text(last)).toBe('Closed');
		}
	});

	it('an open case at its first step: nothing ticked, step 1 current', async () => {
		const { container } = await render(WorkflowStepper, { status: 'open', reached: 'open' });
		expect(steps(container).map(classes)).toEqual([
			['is-current', 'stepper__step'],
			['stepper__step'],
			['stepper__step'],
			['stepper__step'],
			['stepper__step']
		]);
	});
});
