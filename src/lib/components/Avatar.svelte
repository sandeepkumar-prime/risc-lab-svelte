<script lang="ts">
	// The old app-avatar (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	import { initials } from '../format';

	interface Props {
		name?: string | null;
		size?: number;
		class?: string;
	}

	let { name = '', size = 28, class: className = '' }: Props = $props();

	const PALETTE = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed', '#2563eb', '#dc2626'];
	const color = $derived(PALETTE[(name ?? '').split('').reduce((h, c) => h + c.charCodeAt(0), 0) % PALETTE.length]);
</script>

<app-avatar class={className || undefined}>
	<span
		class="avatar"
		style:background={color}
		style:width="{size}px"
		style:height="{size}px"
		style:font-size="{size * 0.4}px"
		title={name ?? undefined}>{initials(name)}</span
	>
</app-avatar>
