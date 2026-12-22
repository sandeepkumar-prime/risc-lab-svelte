<script lang="ts">
	// The old rule editor (risc-lab cba2465, features/rules/rule-editor.component.{ts,html}), RISC-60. The rules are
	// rule-editor.ts beside this file; this is the old template over them. As the old reactive form: `dirty` is set by
	// any input or change in the form (even one typed back to the saved value) and unset only by Discard and a load
	// (a publish reloads); the description shows its message once left (touched); the lookback is outside the form.
	// A change of the id loads again and the newest answer wins (the old switchMap); the previous rule stays on screen
	// until then, and a failed load shows its error, which nothing clears (the old behaviour, kept).
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import { confirmLeave } from '../../../../lib/core/guards/confirm-leave';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { BacktestResult, Rule, RuleParam } from '../../../../lib/core/models';
	import { auth } from '../../../../lib/core/services/auth.svelte';
	import { rules as ruleService } from '../../../../lib/core/services/rules';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { money, relativeTime, ruleNumber, statusLabel } from '../../../../lib/format';
	import {
		DEFAULT_LOOKBACK,
		LOOKBACKS,
		SEVERITIES,
		changed,
		delta,
		descriptionError,
		formFrom,
		paramError,
		paramsInvalid,
		proposed,
		rangeStep,
		type RuleForm
	} from './rule-editor';

	let rule = $state<Rule | null>(null);
	let error = $state('');
	let saving = $state(false);
	let backtesting = $state(false);
	let backtest = $state<{ current: BacktestResult; proposed: BacktestResult } | null>(null);
	let lookback = $state(DEFAULT_LOOKBACK);
	let form = $state<RuleForm>({ severity: 'medium', description: '', params: [] });
	let dirty = $state(false);
	let descriptionTouched = $state(false);

	const canEdit = $derived(auth.hasRole('compliance_officer', 'admin'));
	// A disabled form (a non-editor) is neither invalid nor valid, as Angular's form.disable(): no message, no chip.
	const thresholdsInvalid = $derived(!!rule && canEdit && paramsInvalid(rule, form.params));
	const invalid = $derived(thresholdsInvalid || (canEdit && descriptionError(form.description)));

	confirmLeave(() => dirty);

	function load(r: Rule) {
		rule = r;
		backtest = null;
		form = formFrom(r);
		dirty = false;
		descriptionTouched = false;
	}

	let loadRun = 0;
	$effect(() => {
		const id = page.params.id ?? '';
		const run = ++loadRun;
		// untrack: the request layer reads and writes the app-wide loading count; this effect follows the id only.
		untrack(() => ruleService.get(id)).then(
			(r) => {
				if (run === loadRun) load(r);
			},
			(err: unknown) => {
				if (run === loadRun) error = errorMessage(err);
			}
		);
	});

	function reset() {
		if (!rule) return;
		load(rule);
	}

	async function runBacktest() {
		if (!rule || thresholdsInvalid) return;
		const r = rule;
		backtesting = true;
		// As the old forkJoin: the first request to fail drops the other, so its failure is not toasted too.
		// Each request starts on a task of its own, as the old fake back end's `timer(0)` answered: at zero mock
		// latency the mock settles without a timer, and without this both would fail before either could drop the other.
		const drop = new AbortController();
		const send = async (params: RuleParam[]) => {
			await new Promise((resolve) => setTimeout(resolve, 0));
			if (drop.signal.aborted) throw new DOMException('The request was cancelled.', 'AbortError');
			return ruleService.backtest(r.id, params, lookback, { signal: drop.signal }).catch((err: unknown) => {
				drop.abort();
				throw err;
			});
		};
		try {
			const [current, next] = await Promise.all([send(r.params), send(proposed(r, form.params))]);
			backtest = { current, proposed: next };
			backtesting = false;
		} catch (err) {
			backtesting = false;
			toast.error('Backtest failed', errorMessage(err));
		}
	}

	async function save() {
		if (!rule || invalid) {
			descriptionTouched = true;
			return;
		}
		const r = rule;
		saving = true;
		try {
			const saved = await ruleService.save(r.id, { severity: form.severity, description: form.description, params: proposed(r, form.params) });
			saving = false;
			load(saved);
			toast.success('Rule published', `${saved.code} is now v${saved.version}`);
		} catch {
			saving = false;
		}
	}

	const edited = () => (dirty = true);
</script>

<svelte:head>
	<title>Rule</title>
</svelte:head>

{#if error}<ErrorState title="Could not load rule" message={error} />{/if}
{#if !rule && !error}<Skeleton rows={10} />{/if}

{#if rule}
	<PageHeader
		title="{rule.code} · {rule.name}"
		subtitle="Version {rule.version} · last changed {relativeTime(rule.updatedAt)} by {rule.updatedBy}"
		crumbs={[{ label: 'Detection rules', link: '/rules' }, { label: rule.code }]}
	>
		{#snippet badge()}<span><Badge value={rule!.enabled ? 'active' : 'disabled'} toneOverride={rule!.enabled ? 'success' : 'neutral'} label={rule!.enabled ? 'Enabled' : 'Disabled'} /></span>{/snippet}
		<a class="btn btn--secondary" href="/alerts?q={encodeURIComponent(rule.code)}"><Icon name="bell" size={16} /> View alerts</a>
		{#if canEdit}
			<button class="btn btn--ghost" disabled={!dirty || saving} onclick={reset}>Discard</button>
			<button class="btn btn--primary" disabled={!dirty || invalid || saving} onclick={save}><Icon name="check" size={16} /> Publish v{rule.version + 1}</button>
		{/if}
	</PageHeader>

	{#if !canEdit}
		<div class="banner banner--info"><Icon name="lock" size={16} /> Read-only. Only compliance officers and administrators can change detection logic.</div>
	{/if}

	<div class="grid grid--2-1">
		<form class="stack" novalidate oninput={edited} onchange={edited} onsubmit={(e) => e.preventDefault()}>
			<section class="card">
				<h2 class="card__title">Thresholds</h2>
				<div class="param-list">
					{#each rule.params as p, i (i)}
						<div class="param">
							<div class="param__head">
								<label for="p-{p.key}"><strong>{p.label}</strong></label>
								<span class="muted small">Range {ruleNumber(p.min)}–{ruleNumber(p.max)} {p.unit}</span>
							</div>
							<div class="param__inputs">
								<input type="range" min={p.min} max={p.max} step={rangeStep(p)} bind:value={form.params[i]} aria-label={p.label} disabled={!canEdit} />
								<div class="input-suffix">
									<input class="input" type="number" id="p-{p.key}" min={p.min} max={p.max} bind:value={form.params[i]} disabled={!canEdit} />
									<span>{p.unit}</span>
								</div>
							</div>
							<!-- No whitespace inside: with no message and no chip the footer is :empty and hidden, as the old one. -->
							<div class="param__foot"
								>{#if canEdit && paramError(p, form.params[i] ?? null)}<span class="field__error"
										>Must be between {ruleNumber(p.min)} and {ruleNumber(p.max)}.</span
									>{/if}{#if canEdit && changed(p, form.params[i] ?? null) && !paramError(p, form.params[i] ?? null)}<span class="chip chip--sm"
										>Current {ruleNumber(p.value)} → proposed {ruleNumber(Number(form.params[i]))}</span
									>{/if}</div
							>
						</div>
					{/each}
				</div>
			</section>

			<section class="card">
				<h2 class="card__title">Definition</h2>
				<label class="field">
					<span class="field__label">Alert severity</span>
					<div class="segmented">
						{#each SEVERITIES as s (s)}
							<label class="segmented__option" class:is-active={form.severity === s}
								><input type="radio" name="severity" value={s} bind:group={form.severity} hidden disabled={!canEdit} />{statusLabel(s)}</label
							>
						{/each}
					</div>
				</label>
				<label class="field">
					<span class="field__label">Description</span>
					<textarea class="input" rows="3" bind:value={form.description} onblur={() => (descriptionTouched = true)} disabled={!canEdit}></textarea>
					{#if canEdit && descriptionError(form.description) && descriptionTouched}<span class="field__error"
							>A description of up to 400 characters is required.</span
						>{/if}
				</label>
			</section>
		</form>

		<aside class="stack">
			<section class="card">
				<header class="card__header">
					<div>
						<h2>Backtest</h2>
						<p class="muted">Replay historical transactions against current and proposed thresholds</p>
					</div>
				</header>
				<div class="toolbar toolbar--plain">
					<select class="input" bind:value={lookback} aria-label="Lookback period">
						{#each LOOKBACKS as d (d)}<option value={d}>Last {d} days</option>{/each}
					</select>
					<button class="btn btn--primary" disabled={backtesting || thresholdsInvalid} onclick={runBacktest}
						><Icon name="play" size={16} /> {backtesting ? 'Running…' : 'Run backtest'}</button
					>
				</div>
				{#if !backtest && !backtesting}
					<EmptyState icon="activity" title="No backtest yet" message="Adjust thresholds, then run a backtest to see the alert volume impact before publishing." />
				{/if}
				{#if backtesting}<Skeleton rows={4} />{/if}
				{#if backtest && !backtesting}
					<table class="table table--compact">
						<thead><tr><th></th><th class="num">Current</th><th class="num">Proposed</th><th class="num">Δ</th></tr></thead>
						<tbody>
							<tr
								><td>Alerts</td><td class="num">{backtest.current.alerts}</td><td class="num"><strong>{backtest.proposed.alerts}</strong></td><td
									class="num"
									class:text-danger={backtest.proposed.alerts > backtest.current.alerts}
									class:text-success={backtest.proposed.alerts < backtest.current.alerts}>{delta(backtest.current.alerts, backtest.proposed.alerts)}</td
								></tr
							>
							<tr
								><td>Customers</td><td class="num">{backtest.current.customersImpacted}</td><td class="num"><strong>{backtest.proposed.customersImpacted}</strong></td><td
									class="num">{delta(backtest.current.customersImpacted, backtest.proposed.customersImpacted)}</td
								></tr
							>
							<tr
								><td>Est. false positives</td><td class="num">{backtest.current.estimatedFalsePositiveRate}%</td><td class="num"
									><strong>{backtest.proposed.estimatedFalsePositiveRate}%</strong></td
								><td class="num">{delta(backtest.current.estimatedFalsePositiveRate, backtest.proposed.estimatedFalsePositiveRate)}</td></tr
							>
						</tbody>
					</table>
					<p class="muted small">{ruleNumber(backtest.proposed.evaluatedTransactions)} transactions evaluated.</p>
					<h3 class="section-title">Sample alerts (proposed)</h3>
					{#if !backtest.proposed.sample.length}
						<EmptyState icon="check" title="No alerts" message="The proposed thresholds would not fire in this period." />
					{/if}
					<ul class="list">
						{#each backtest.proposed.sample as s, i (i)}
							<li>
								<a class="list__item" href="/customers/{s.customerId}">
									<span class="list__main"><strong>{s.customerName}</strong><span class="muted small">{s.reason}</span></span>
									<span class="num">{money(s.amount)}<div class="muted small">{s.count} txns</div></span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		</aside>
	</div>
{/if}
