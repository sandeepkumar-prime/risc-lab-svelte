<script lang="ts" module>
	// The old app-badge (risc-lab cba2465, src/app/shared/components/ui.components.ts 55-100): its tone table, unchanged.
	const TONES: Record<string, string> = {
		new: 'info',
		in_review: 'warning',
		escalated: 'violet',
		closed_fp: 'neutral',
		closed_tp: 'danger',
		open: 'info',
		investigating: 'warning',
		pending_review: 'violet',
		sar_filed: 'danger',
		closed: 'neutral',
		draft: 'neutral',
		approved: 'success',
		filed: 'success',
		rejected: 'danger',
		low: 'success',
		medium: 'warning',
		high: 'orange',
		critical: 'danger',
		verified: 'success',
		pending: 'warning',
		expired: 'danger',
		cleared: 'success',
		true_match: 'danger',
		active: 'success',
		dormant: 'neutral',
		frozen: 'danger',
		inactive: 'neutral'
	};
</script>

<script lang="ts">
	import { statusLabel } from '../format';

	interface Props {
		value?: string | null;
		kind?: 'alert' | 'case' | 'sar' | 'role' | 'scenario' | 'plain';
		label?: string;
		dot?: boolean;
		toneOverride?: string;
	}

	let { value = '', kind = 'plain', label = '', dot = true, toneOverride = '' }: Props = $props();

	// As the old getter: the override, else the table's tone for the value, else neutral.
	const tone = $derived(toneOverride || TONES[value ?? ''] || 'neutral');
</script>

<!-- One line, as the old template: no whitespace around the dot or the text. -->
<app-badge><span class="badge badge--{tone}">{#if dot}<span class="badge__dot"></span>{/if}{label || statusLabel(value, kind)}</span></app-badge>
