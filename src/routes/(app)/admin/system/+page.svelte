<script lang="ts">
	// The old system settings page (risc-lab cba2465, features/admin/system-settings.component.ts); system-settings.ts
	// holds the logic. `mockDb` is a plain object, so what the page shows of it (counts, seed line, storage used, theme)
	// is a snapshot taken by refresh(): when the page opens, at every click and key release, and once more 400 ms
	// later, after the mock back end's 300 ms delayed save. The old page read them at each Angular redraw, which those
	// events and the save's timer caused (probe in docs/cards/RISC-62.md, Plan).
	import { onDestroy } from 'svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import { mockDb } from '../../../../lib/core/http/api';
	import { referenceData, type FxRates } from '../../../../lib/core/reference';
	import { confirm } from '../../../../lib/core/services/confirm.svelte';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { formatDate } from '../../../../lib/format';
	import {
		appliedMessage,
		BUILD,
		counts as countRows,
		isInvalid,
		kbLabel,
		percentLabel,
		PRESETS,
		RESET_PROMPT,
		toSettings,
		type SettingsDraft
	} from './system-settings';

	let draft = $state<SettingsDraft>({ ...mockDb.settings });
	const invalid = $derived(isInvalid(draft));

	const read = () => ({
		counts: countRows(mockDb.state),
		seededAt: mockDb.state.seededAt,
		version: mockDb.state.version,
		storageKb: (localStorage.getItem('riskguard.mockdb')?.length ?? 0) / 1024,
		theme: document.documentElement.dataset['theme'] === 'dark' ? 'Dark' : 'Light'
	});
	let shown = $state(read());
	let later: ReturnType<typeof setTimeout> | undefined;
	function refresh(): void {
		shown = read();
		clearTimeout(later);
		later = setTimeout(() => (shown = read()), 400);
	}
	onDestroy(() => clearTimeout(later));

	let countryCount = $state(0);
	let fx = $state<FxRates | null>(null);
	referenceData.countries().then(
		(list) => (countryCount = list.length),
		() => {}
	);
	referenceData.fx().then(
		(rates) => (fx = rates),
		() => {}
	);

	function presets(kind: keyof typeof PRESETS): void {
		draft = { ...draft, ...PRESETS[kind] };
	}

	function apply(): void {
		mockDb.updateSettings(toSettings(draft));		toast.success('Mock API updated', appliedMessage(draft.failureRate));
	}

	async function reset(): Promise<void> {
		const r = await confirm.ask(RESET_PROMPT);
		if (!r.confirmed) return;
		mockDb.reset();
		location.reload();
	}
</script>

<svelte:window onclick={refresh} onkeyup={refresh} />

<svelte:head>
	<title>System · RiskGuard</title>
</svelte:head>

<div class="grid grid--2">
	<section class="card">
		<h2 class="card__title">Mock API behaviour</h2>
		<p class="muted mb">Every <code>/api/*</code> call is served in the browser by an HTTP interceptor. Tune it to exercise loading and error states.</p>
		<div class="form-row">
			<label class="field">
				<span class="field__label">Min latency (ms)</span>
				<input class="input" type="number" min="0" max="5000" step="50" bind:value={draft.minLatency} />
			</label>
			<label class="field">
				<span class="field__label">Max latency (ms)</span>
				<input class="input" type="number" min="0" max="10000" step="50" bind:value={draft.maxLatency} />
			</label>
		</div>
		<label class="field">
			<span class="field__label">Random failure rate: {percentLabel(draft.failureRate)}%</span>
			<input type="range" min="0" max="0.5" step="0.05" bind:value={draft.failureRate} />
			<span class="field__hint">Fails that share of requests with HTTP 503 so you can see error and retry states.</span>
		</label>
		<label class="toggle-row">
			<input type="checkbox" bind:checked={draft.persist} />
			<!-- The space between the two lines is not drawn: the span is a grid. -->
			<span><strong>Persist demo data in this browser</strong> <small>Saves changes to localStorage so they survive a reload.</small></span>
		</label>
		{#if invalid}
			<span class="field__error">Max latency must be greater than or equal to min latency.</span>
		{/if}
		<div class="form-actions">
			<button class="btn btn--ghost" onclick={() => presets('fast')}>Instant</button>
			<button class="btn btn--ghost" onclick={() => presets('slow')}>Slow network</button>
			<button class="btn btn--ghost" onclick={() => presets('flaky')}>Flaky</button>
			<span class="toolbar__spacer"></span>
			<button class="btn btn--primary" disabled={invalid} onclick={apply}>Apply settings</button>
		</div>
	</section>

	<section class="card">
		<h2 class="card__title">Demo data</h2>
		<p class="muted">Generated deterministically on {formatDate(shown.seededAt, 'MMM d, y, h:mm a')}. Seed version {shown.version}.</p>
		<div class="kv-grid kv-grid--3">
			{#each shown.counts as c (c.label)}<div><span>{c.label}</span><strong>{c.value}</strong></div>{/each}
		</div>
		<div class="callout callout--danger mt">
			<div><strong>Reset demo data</strong><p class="muted small">Discards every alert decision, case, SAR, onboarding and setting change, then reseeds.</p></div>
			<button class="btn btn--danger" onclick={reset}><Icon name="refresh" size={16} /> Reset</button>
		</div>
	</section>

	<section class="card">
		<h2 class="card__title">Public data sources</h2>
		<ul class="source-list">
			<li>
				<Icon name="globe" size={18} />
				<div><strong>Country reference data</strong><span class="muted small">jsDelivr · world-countries dataset, with a bundled fallback list</span></div>
				<Badge value={countryCount ? 'live' : 'loading'} toneOverride="success" label={`${countryCount || 0} countries`} />
			</li>
			{#if fx}
				<li>
					<Icon name="trend-up" size={18} />
					<div><strong>FX rates</strong><span class="muted small">open.er-api.com · base {fx.base} · {formatDate(fx.updatedAt, 'MMM d, HH:mm')}</span></div>
					<Badge value={fx.source} toneOverride={fx.source === 'live' ? 'success' : 'warning'} label={fx.source === 'live' ? 'Live' : 'Fallback'} />
				</li>
			{/if}
		</ul>
	</section>

	<section class="card">
		<h2 class="card__title">Session</h2>
		<dl class="dl">
			<dt>Build</dt><dd>{BUILD}</dd>
			<dt>Storage used</dt><dd>{kbLabel(shown.storageKb)} KB</dd>
			<dt>Theme</dt><dd>{shown.theme}</dd>
		</dl>
	</section>
</div>
