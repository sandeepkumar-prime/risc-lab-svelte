<script lang="ts">
	// The old workflow stepper (risc-lab cba2465, features/cases/workflow-stepper.component.ts), RISC-47: the five
	// case steps, done ones ticked, the current one marked, and a locked "Closed" step after them for a closed case.
	import type { CaseStatus } from '../core/models';
	import { CASE_STATUS_LABEL } from '../core/reference';
	import Icon from './Icon.svelte';

	interface Props {
		status?: CaseStatus;
		/** Furthest stage reached before closure, inferred from the timeline by the page. */
		reached?: CaseStatus;
	}

	let { status = 'open', reached = 'open' }: Props = $props();

	const FLOW: CaseStatus[] = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed'];
	const current = $derived(status === 'closed' ? FLOW.indexOf(reached) + 1 : FLOW.indexOf(status));
</script>

<app-workflow-stepper>
	<ol class="stepper" class:stepper--closed={status === 'closed'}>
		{#each FLOW as s, i (s)}
			<li class="stepper__step" class:is-done={i < current} class:is-current={i === current}>
				<span class="stepper__dot"
					>{#if i < current}<Icon name="check" size={12} stroke={3} />{:else}{i + 1}{/if}</span
				>
				<span class="stepper__label">{CASE_STATUS_LABEL[s]}</span>
			</li>
		{/each}
		{#if status === 'closed'}
			<li class="stepper__step stepper__step--closed">
				<span class="stepper__dot"><Icon name="lock" size={12} /></span><span class="stepper__label">Closed</span>
			</li>
		{/if}
	</ol>
</app-workflow-stepper>
