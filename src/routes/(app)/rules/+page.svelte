<script lang="ts">
	// The old rule library (risc-lab cba2465, features/rules/rule-list.component.ts), RISC-60. The rules are
	// rule-list.ts beside this file; this is the old inline template over them. The switch follows the old toggle:
	// enabling saves { enabled } at once; disabling asks first, and a Cancel puts the switch back on and sends
	// nothing; a failed save puts the switch back (the error toast is the request layer's, RISC-11).
	import { onMount } from 'svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import StatCard from '../../../lib/components/StatCard.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Rule } from '../../../lib/core/models';
	import { auth } from '../../../lib/core/services/auth.svelte';
	import { confirm } from '../../../lib/core/services/confirm.svelte';
	import { rules as ruleService } from '../../../lib/core/services/rules';
	import { toast } from '../../../lib/core/services/toast.svelte';
	import { relativeTime } from '../../../lib/format';
	import { avgFp, avgFpTone, disablePrompt, enabledCount, fpColour, noisiest, toggleToast, totalAlerts } from './rule-list';

	let rules = $state<Rule[] | null>(null);
	let error = $state('');
	let busyId = $state('');

	const canEdit = $derived(auth.hasRole('compliance_officer', 'admin'));
	const avg = $derived(rules ? avgFp(rules) : 0);
	const noisy = $derived(rules ? noisiest(rules) : undefined);

	function load() {
		error = '';
		ruleService.list().then(
			(r) => (rules = r),
			(err: unknown) => (error = errorMessage(err))
		);
	}

	onMount(load);

	async function toggle(rule: Rule, ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const enabled = input.checked;
		const apply = async () => {
			busyId = rule.id;
			try {
				const saved = await ruleService.save(rule.id, { enabled });
				rules = rules!.map((r) => (r.id === saved.id ? saved : r));
				busyId = '';
				toast.success(...toggleToast(enabled, saved));
			} catch {
				input.checked = !enabled;
				busyId = '';
			}
		};
		if (enabled) return apply();
		const r = await confirm.ask(disablePrompt(rule));
		if (r.confirmed) await apply();
		else input.checked = true;
	}
</script>

<svelte:head>
	<title>Detection rules · RiskGuard</title>
</svelte:head>

<PageHeader title="Detection rules" subtitle="Transaction-monitoring scenarios. Tune thresholds, backtest the impact, and keep a versioned audit trail." />

{#if rules}
	<div class="grid grid--stats">
		<StatCard label="Active rules" value={`${enabledCount(rules)} / ${rules.length}`} icon="sliders" tone="blue" />
		<StatCard label="Alerts (30 days)" value={totalAlerts(rules)} icon="bell" tone="amber" />
		<StatCard label="Avg. false-positive rate" value={`${avg}%`} hint="Closed as false positive" icon="activity" tone={avgFpTone(avg)} />
		<StatCard label="Noisiest rule" value={noisy?.code ?? '–'} hint={noisy ? `${noisy.falsePositiveRate}% false positives` : ''} icon="alert" tone="violet" />
	</div>
{/if}

<section class="card card--flush mt">
	{#if error}<ErrorState message={error} onretry={load} />{/if}
	{#if !rules && !error}<Skeleton rows={8} class="pad" />{/if}
	{#if rules}
		<div class="table-wrap">
			<table class="table">
				<thead>
					<tr><th>Rule</th><th class="hide-md">Scenario</th><th>Severity</th><th class="num">Alerts 30d</th><th class="hide-sm">False positives</th><th class="hide-md">Version</th><th>Enabled</th></tr>
				</thead>
				<tbody>
					{#each rules as r (r.id)}
						<tr class:is-muted={!r.enabled}>
							<td><a class="link-strong" href="/rules/{r.id}">{r.code} · {r.name}</a><div class="muted small truncate rule-desc">{r.description}</div></td>
							<td class="hide-md"><Badge value={r.category} kind="scenario" dot={false} /></td>
							<td><Badge value={r.severity} /></td>
							<td class="num">{r.alertsLast30}</td>
							<td class="hide-sm">
								<div class="factor-bar">
									<div class="bar-list__track"><div class="bar-list__fill" style:width="{r.falsePositiveRate}%" style:background={fpColour(r.falsePositiveRate)}></div></div>
									<span>{r.falsePositiveRate}%</span>
								</div>
							</td>
							<td class="hide-md">v{r.version}<div class="muted small">{relativeTime(r.updatedAt)} · {r.updatedBy}</div></td>
							<td>
								<label class="switch" class:is-disabled={!canEdit} title={canEdit ? '' : 'Only compliance officers and admins can change rules'}>
									<input type="checkbox" checked={r.enabled} disabled={!canEdit || busyId === r.id} onchange={(e) => toggle(r, e)} aria-label="Enable {r.code}" />
									<span class="switch__track"></span>
								</label>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
