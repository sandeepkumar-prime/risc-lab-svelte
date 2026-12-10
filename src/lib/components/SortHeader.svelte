<script lang="ts" module>
	export interface SortState {
		sort: string;
		dir: 'asc' | 'desc';
	}
</script>

<script lang="ts">
	// The old th[appSort] (risc-lab cba2465, src/app/shared/components/ui.components.ts). A component cannot sit on
	// a <th> in Svelte, so it draws the <th> itself; its input appSort becomes key, its output sortChange onsortchange.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		key?: string;
		state?: SortState;
		onsortchange?: (state: SortState) => void;
		/** The column's label. */
		children?: Snippet;
		class?: string;
	}

	let { key = '', state = { sort: '', dir: 'desc' }, onsortchange, children, class: className = '' }: Props = $props();

	const active = $derived(state.sort === key);
	const ariaSort = $derived(active ? (state.dir === 'asc' ? 'ascending' : 'descending') : 'none');

	function toggle() {
		onsortchange?.({ sort: key, dir: active && state.dir === 'desc' ? 'asc' : 'desc' });
	}
</script>

<th class={className || undefined} aria-sort={ariaSort}>
	<button type="button" class="sort-header" onclick={toggle}>
		{@render children?.()}
		<Icon
			name={active && state.dir === 'asc' ? 'chevron-up' : 'chevron-down'}
			size={14}
			class={active ? '' : 'sort-header__icon--idle'}
		/>
	</button>
</th>
