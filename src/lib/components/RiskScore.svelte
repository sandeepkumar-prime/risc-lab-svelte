<script lang="ts">
	// The old app-risk-score gauge (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	interface Props {
		score?: number;
		level?: string;
		size?: number;
		class?: string;
	}

	let { score = 0, level = 'low', size = 44, class: className = '' }: Props = $props();
</script>

<app-risk-score class={className || undefined}>
	<div class="risk-gauge" style:width="{size}px" style:height="{size}px" title="Risk score {score}">
		<svg viewBox="0 0 36 36">
			<circle cx="18" cy="18" r="15.9" class="risk-gauge__track"></circle>
			<circle cx="18" cy="18" r="15.9" class="risk-gauge__bar risk-gauge__bar--{level}" stroke-dasharray="{score} 100"></circle>
		</svg>
		<span class="risk-gauge__value" style:font-size="{size / 3.2}px">{score}</span>
	</div>
</app-risk-score>
