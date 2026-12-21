<script lang="ts">
	// The old screening search (risc-lab cba2465, features/screening/screening-search.component.{ts,html}), RISC-56:
	// screen a name against the chosen lists, read the ranked hits and record a decision. The rules are in
	// screening.ts. `?name=` and `?country=` are read once when the page opens, as the old route snapshot was.
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import { autofocus } from '../../../lib/actions';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Country, ScreeningRequest, ScreeningRun, WatchlistSource } from '../../../lib/core/models';
	import { confirm } from '../../../lib/core/services/confirm.svelte';
	import { screening } from '../../../lib/core/services/screening';
	import { toast } from '../../../lib/core/services/toast.svelte';
	import { referenceData } from '../../../lib/core/reference';
	import { flag, relativeTime, statusLabel } from '../../../lib/format';
	import HitList from './HitList.svelte';
	import {
		ALL_SOURCES,
		DEFAULT_REQUEST,
		bannerKind,
		bannerTexts,
		canScreen,
		decisionPrompt,
		decisionToast,
		examples as exampleNames,
		nameInvalid,
		resultsLine,
		toggleSource
	} from './screening';

	let model = $state<ScreeningRequest>({ ...DEFAULT_REQUEST, sources: [...ALL_SOURCES] });
	let run = $state<ScreeningRun | null>(null);
	let running = $state(false);
	let deciding = $state(false);
	let error = $state('');
	let recent = $state<ScreeningRun[]>([]);
	let examples = $state<string[]>([]);
	let countries = $state<Country[]>([]);
	let submitted = $state(false);

	void referenceData.countries().then((list) => (countries = list));

	onMount(() => {
		const p = page.url.searchParams;
		if (p.get('name')) {
			model.name = p.get('name')!;
			model.country = p.get('country') ?? '';
			screen();
		}
		loadRecent();
		screening.watchlist({ pageSize: 40, sort: 'id', dir: 'asc' }).then(
			(r) => (examples = exampleNames(r.items)),
			() => {}
		);
	});

	function loadRecent(): void {
		screening.history({ pageSize: 6 }).then(
			(r) => (recent = r.items),
			() => (recent = [])
		);
	}

	function onSubmit(event: SubmitEvent): void {
		event.preventDefault();
		submitted = true;
		screen();
	}

	function useExample(name: string): void {
		model.name = name;
		screen();
	}

	function screen(): void {
		if (!canScreen(model)) return;
		running = true;
		error = '';
		screening.search({ ...$state.snapshot(model), name: model.name.trim() }).then(
			(r) => {
				run = r;
				running = false;
				loadRecent();
			},
			(err: unknown) => {
				error = errorMessage(err);
				running = false;
			}
		);
	}

	async function decide(decision: ScreeningRun['decision']): Promise<void> {
		if (!run) return;
		const current = run;
		const r = await confirm.ask(decisionPrompt(current, decision));
		let updated: ScreeningRun | null = null;
		if (r.confirmed) {
			deciding = true;
			updated = await screening.decide(current.id, decision, r.comment).catch(() => null);
		}
		deciding = false;
		if (!updated) return;
		run = { ...current, decision: updated.decision };
		const t = decisionToast(current, updated);
		toast.success(t.title, t.message);
		loadRecent();
	}

	function reset(): void {
		model = { ...DEFAULT_REQUEST, sources: [...ALL_SOURCES] };
		run = null;
		error = '';
		submitted = false;
	}

	const has = (s: WatchlistSource) => model.sources.includes(s);
</script>

<svelte:head>
	<title>Screening · RiskGuard</title>
</svelte:head>

<div class="detail-grid">
	<div class="detail-grid__main">
		<section class="card">
			<form onsubmit={onSubmit} novalidate>
				<div class="screen-input">
					<div class="input-icon">
						<Icon name="search" size={18} />
						<input
							class="input input--lg"
							name="name"
							bind:value={model.name}
							required
							minlength="2"
							placeholder="Full name of a person or entity…"
							autocomplete="off"
							use:autofocus
						/>
					</div>
					<button class="btn btn--primary btn--lg" type="submit" disabled={running}
						><Icon name="shield-check" size={16} /> {running ? 'Screening…' : 'Screen'}</button
					>
				</div>
				{#if submitted && nameInvalid(model.name)}<span class="field__error">Enter at least 2 characters.</span>{/if}
				<div class="examples">
					<span class="muted small">Try:</span>
					{#each examples as e, i (i)}
						<button type="button" class="chip chip--button" onclick={() => useExample(e)}>{e}</button>
					{/each}
				</div>

				<div class="form-row mt">
					<label class="field">
						<span class="field__label">Party type</span>
						<select class="input" name="type" bind:value={model.type}>
							<option value="">Individuals &amp; entities</option>
							<option value="individual">Individuals only</option>
							<option value="entity">Entities only</option>
						</select>
					</label>
					<label class="field">
						<span class="field__label">Country (boosts same-country matches)</span>
						<select class="input" name="country" bind:value={model.country}>
							<option value="">Not specified</option>
							{#each countries as c (c.code)}
								<option value={c.code}>{flag(c.code)} {c.name}</option>
							{/each}
						</select>
					</label>
					<label class="field">
						<span class="field__label">Match threshold: <strong>{model.threshold}%</strong></span>
						<input type="range" class="range" name="threshold" min="70" max="100" step="1" bind:value={model.threshold} />
						<span class="field__hint">Lower thresholds surface more potential matches and more noise.</span>
					</label>
				</div>

				<div class="field">
					<span class="field__label">Lists to screen against</span>
					<div class="chip-toggle-group">
						{#each ALL_SOURCES as s (s)}
							<button
								type="button"
								class="chip-toggle"
								class:is-active={has(s)}
								onclick={() => (model.sources = toggleSource(model.sources, s))}
								aria-pressed={has(s)}
								>{#if has(s)}<Icon name="check" size={12} stroke={3} />{/if} {s}</button
							>
						{/each}
					</div>
					{#if !model.sources.length}<span class="field__error">Select at least one list.</span>{/if}
				</div>
				<button type="button" class="btn btn--link btn--sm" onclick={reset}>Reset form</button>
			</form>
		</section>

		{#if error}
			<div class="banner banner--danger mt" role="alert"><Icon name="alert" size={16} /> {error}</div>
		{/if}
		{#if running && !run}
			<Skeleton class="mt" rows={4} height={56} />
		{/if}

		{#if run}
			<section class="card mt">
				<header class="card__header">
					<div>
						<h2>Results for “{run.query}”</h2>
						<p class="muted">{resultsLine(run)}</p>
					</div>
					<Badge value={run.decision} label={statusLabel(run.decision)} />
				</header>

				<div class="banner banner--{bannerKind(run)}">
					<Icon name={run.hitCount ? 'alert' : 'check'} size={16} />
					{#each bannerTexts(run, model.threshold) as text (text)}<span>{text}</span>{/each}
				</div>

				<HitList hits={run.hits} />

				{#if run.hitCount && run.decision === 'pending'}
					<div class="decision-bar">
						<span class="muted">Record your decision:</span>
						<button class="btn btn--secondary" onclick={() => decide('cleared')} disabled={deciding}><Icon name="check" size={14} /> No match</button>
						<button class="btn btn--secondary" onclick={() => decide('escalated')} disabled={deciding}
							><Icon name="arrow-up-right" size={14} /> Escalate</button
						>
						<button class="btn btn--danger" onclick={() => decide('true_match')} disabled={deciding}
							><Icon name="flag" size={14} /> Confirm true match</button
						>
					</div>
				{/if}
			</section>
		{/if}

		{#if !run && !running}
			<section class="card mt">
				<EmptyState
					icon="shield-check"
					title="Screen a customer, counterparty or beneficiary"
					message="Names are normalised (accents, titles, legal suffixes) and compared with Jaro-Winkler similarity across names and known aliases, regardless of word order."
				/>
			</section>
		{/if}
	</div>

	<aside class="detail-grid__side">
		<section class="card">
			<header class="card__header"><h2>Recent screenings</h2><a class="btn btn--link btn--sm" href="/screening/history">View all</a></header>
			{#if !recent.length}<EmptyState icon="clock" title="No screenings yet" />{/if}
			<ul class="list">
				{#each recent as r (r.id)}
					<li>
						<a class="list__item" href="/screening/history?q={encodeURIComponent(r.id)}">
							<span class="list__main"><strong class="truncate">{r.query}</strong><span class="muted">{r.by} · {relativeTime(r.at)}</span></span>
							<Badge value={r.decision} dot={false} />
						</a>
					</li>
				{/each}
			</ul>
		</section>
		<section class="card">
			<header class="card__header"><h2>How scores work</h2></header>
			<ul class="legend-list">
				<li><span class="hit__score hit__score--strong">95+</span> Strong match – treat as a hit until disproven</li>
				<li><span class="hit__score hit__score--possible">90+</span> Possible match – verify identifiers</li>
				<li><span class="hit__score hit__score--weak">&lt;90</span> Weak similarity – usually a false positive</li>
			</ul>
		</section>
	</aside>
</div>
