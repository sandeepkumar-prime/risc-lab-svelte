<script lang="ts">
	// The SAR filing editor, ported from the reference's features/sar/sar-editor.component.ts and .html (risc-lab
	// cba2465) for RISC-59. The rules are in sar-editor.ts; this file holds the old component's state and requests:
	// one load per id (a newer id's load makes an older answer ignored, as switchMap did), Save only when the form
	// changed, Submit saves first, the reviewer actions ask first, and leaving with unsaved edits asks (the old
	// PendingChangesGuard). Dirty and touched follow Angular's: an edit makes the form dirty, a blur touches a field,
	// a load clears both, a save clears only dirty.
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import { confirmLeave } from '../../../../lib/core/guards/confirm-leave';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { Role, Sar } from '../../../../lib/core/models';
	import { SAR_STATUS_LABEL } from '../../../../lib/core/reference';
	import { auth } from '../../../../lib/core/services/auth.svelte';
	import { confirm, type ConfirmOptions } from '../../../../lib/core/services/confirm.svelte';
	import { sars, type SarAction } from '../../../../lib/core/services/sars';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { formatDate, relativeTime } from '../../../../lib/format';
	import {
		FLOW,
		JURISDICTIONS,
		MIN_NARRATIVE,
		NARRATIVE_PROMPTS,
		SUBJECT_ROLES,
		TYPOLOGIES,
		checklist,
		errors,
		flowIndex,
		formFromSar,
		invalid,
		isEditable,
		isPreparer,
		isReviewer,
		narrativeLength,
		newSubject,
		sarFromForm,
		stepClass,
		toggleTypology,
		type SarForm
	} from './sar-editor';

	const hasRole = (...roles: Role[]) => auth.hasRole(...roles);
	const FIELDS = ['jurisdiction', 'amount', 'activityStart', 'activityEnd', 'typologies', 'narrative'];

	let sar = $state<Sar | null>(null);
	let error = $state('');
	let busy = $state(false);
	let form = $state<SarForm>(blank());
	let dirty = $state(false);
	let disabled = $state(false);
	/** Touched fields by name, and each subject row's name field (moved with its row, as a FormArray's control). */
	let touched = $state<Record<string, boolean>>({});
	let touchedNames = $state<boolean[]>([]);
	let run = 0;

	const editable = $derived(isEditable(sar, hasRole));
	const reviewer = $derived(isReviewer(hasRole));
	const preparer = $derived(isPreparer(sar, auth.user?.name));
	const step = $derived(flowIndex(sar));
	const errs = $derived(errors(form));
	const items = $derived(checklist(form, disabled));
	const length = $derived(narrativeLength(form));

	confirmLeave(() => editable && dirty);

	$effect(() => {
		const id = page.params['id'] ?? '';
		untrack(() => open(id));
	});

	function blank(): SarForm {
		return { jurisdiction: 'FinCEN (US)', amount: 0, activityStart: '', activityEnd: '', typologies: [], subjects: [newSubject()], narrative: '' };
	}

	function open(id: string): void {
		const mine = ++run;
		sar = null;
		error = '';
		sars.get(id).then(
			(answer) => {
				if (mine === run) load(answer);
			},
			(err: unknown) => {
				if (mine === run) error = errorMessage(err);
			}
		);
	}

	function load(answer: Sar): void {
		sar = answer;
		form = formFromSar(answer);
		dirty = false;
		touched = {};
		touchedNames = form.subjects.map(() => false);
		disabled = !isEditable(answer, hasRole);
	}

	const edited = () => (dirty = true);
	const touch = (name: string) => () => (touched[name] = true);
	// A field's message needs it touched; a load clears touched and is the only thing that disables the form, so a
	// read-only SAR shows none, as Angular's disabled controls have no errors.
	const err = (name: string) => !!touched[name] && !!errs[name];
	const nameErr = (i: number) => !!touchedNames[i] && !!errs[`subjects.${i}.name`];

	function onToggle(t: string): void {
		form.typologies = toggleTypology(form.typologies, t);
		dirty = true;
		touched['typologies'] = true;
	}

	function addSubject(): void {
		form.subjects.push(newSubject());
		touchedNames.push(false);
		dirty = true;
	}

	function removeSubject(i: number): void {
		form.subjects.splice(i, 1);
		touchedNames.splice(i, 1);
		dirty = true;
	}

	/** The old persist(): null where the old stream ended without a value. */
	async function persist(): Promise<Sar | null> {
		if (!sar) return null;
		if (!dirty) return sar;
		busy = true;
		const next = sarFromForm(sar, $state.snapshot(form) as SarForm);
		try {
			const saved = await sars.save(next);
			busy = false;
			sar = saved;
			dirty = false;
			return saved;
		} catch {
			busy = false;
			return null;
		}
	}

	async function save(): Promise<void> {
		if (await persist()) toast.success('Draft saved', sar!.id);
	}

	async function submit(): Promise<void> {
		for (const name of FIELDS) touched[name] = true;
		touchedNames = form.subjects.map(() => true);
		if (invalid(form)) {
			toast.error('SAR is incomplete', 'Complete every item in the filing checklist before submitting.');
			return;
		}
		const saved = await persist();
		if (!saved) return;
		let answer: Sar;
		try {
			answer = await sars.action(saved.id, 'submit');
		} catch {
			return;
		}
		load(answer);
		toast.success('Submitted for review', 'A compliance officer must approve it before filing.');
	}

	async function runAction(action: Exclude<SarAction, 'submit'>, options: ConfirmOptions, done: (answer: Sar) => void): Promise<void> {
		const r = await confirm.ask(options);
		if (!r.confirmed) return;
		let answer: Sar;
		try {
			answer = await sars.action(sar!.id, action, r.comment);
		} catch {
			return;
		}
		load(answer);
		done(answer);
	}

	function approve(): void {
		void runAction(
			'approve',
			{ title: `Approve ${sar!.id}?`, message: 'You confirm the narrative and supporting evidence meet the filing standard.', confirmLabel: 'Approve', commentLabel: 'Reviewer comment (optional)' },
			(s) => toast.success('SAR approved', `${s.id} is ready to file.`)
		);
	}

	function returnToPreparer(): void {
		void runAction(
			'reject',
			{ title: 'Return to preparer', message: `${sar!.preparedBy} will be asked to revise the SAR.`, confirmLabel: 'Return SAR', danger: true, commentLabel: 'What needs to change?', commentRequired: true },
			(s) => toast.info('SAR returned', `${s.id} sent back to ${s.preparedBy}.`)
		);
	}

	function file(): void {
		void runAction(
			'file',
			{ title: `File with ${sar!.jurisdiction}?`, message: 'The report will be transmitted to the regulator (simulated) and can no longer be edited.', confirmLabel: 'File SAR' },
			(s) => toast.success('SAR filed', `Regulator reference ${s.referenceNo}`)
		);
	}
</script>

<svelte:head>
	<title>SAR</title>
</svelte:head>

{#if error}
	<ErrorState title="Could not load SAR" message={error} />
{/if}
{#if !sar && !error}
	<Skeleton rows={10} />
{/if}

{#if sar}
	<PageHeader
		title={`${sar.id} · ${sar.customerName}`}
		subtitle={`Prepared by ${sar.preparedBy} · created ${formatDate(sar.createdAt, 'MMM d, y')}`}
		crumbs={[{ label: 'SAR filings', link: '/sar' }, { label: sar.id }]}
	>
		{#snippet badge()}<Badge value={sar?.status} kind="sar" />{/snippet}
		<a class="btn btn--secondary" href={`/cases/${sar.caseId}`}><Icon name="folder" size={16} /> {sar.caseId}</a>
		{#if editable}
			<button class="btn btn--secondary" disabled={busy || !dirty} onclick={save}>Save draft</button>
			<button class="btn btn--primary" disabled={busy} onclick={submit}><Icon name="send" size={16} /> Submit for review</button>
		{/if}
		{#if reviewer}
			{#if sar.status === 'in_review' || sar.status === 'approved'}
				<button class="btn btn--secondary" onclick={returnToPreparer}>Return to preparer</button>
			{/if}
			{#if sar.status === 'in_review'}
				<button class="btn btn--primary" disabled={preparer} title={preparer ? 'Four-eyes principle: you prepared this SAR' : ''} onclick={approve}
					><Icon name="check" size={16} /> Approve</button
				>
			{/if}
			{#if sar.status === 'approved'}
				<button class="btn btn--primary" onclick={file}><Icon name="send" size={16} /> File with regulator</button>
			{/if}
		{/if}
	</PageHeader>

	<div class="card card--stepper">
		<ol class="stepper">
			{#each FLOW as s, i (s)}
				<li class={['stepper__step', stepClass(i, step, sar.status)]}>
					<span class="stepper__dot">{#if i < step || sar.status === 'filed'}<Icon name="check" size={12} />{:else}{i + 1}{/if}</span>
					<span class="stepper__label">{SAR_STATUS_LABEL[s]}</span>
				</li>
			{/each}
		</ol>
	</div>

	{#if sar.status === 'rejected'}
		<div class="banner banner--danger"><Icon name="message" size={16} /><span><strong>Returned by {sar.reviewer}:</strong> {sar.reviewComment}</span></div>
	{/if}
	{#if sar.status === 'in_review' && reviewer && preparer}
		<div class="banner banner--info"><Icon name="info" size={16} /> You prepared this SAR, so a different compliance officer must approve it.</div>
	{/if}
	{#if sar.status === 'in_review' && !reviewer}
		<div class="banner banner--info"><Icon name="clock" size={16} /> Awaiting compliance officer review. The SAR is read-only until it is returned or approved.</div>
	{/if}
	{#if sar.status === 'filed'}
		<div class="banner banner--success">
			<Icon name="check" size={16} /><span
				>Filed with {sar.jurisdiction} on {formatDate(sar.filedAt, 'MMM d, y, h:mm a')} · reference <strong class="mono">{sar.referenceNo}</strong></span
			>
		</div>
	{/if}

	<div class="detail-grid">
		<form class="detail-grid__main" novalidate onsubmit={(e) => e.preventDefault()}>
			<section class="card">
				<h2 class="card__title">Filing details</h2>
				<div class="form-row">
					<label class="field">
						<span class="field__label">Jurisdiction / FIU</span>
						<select class="input" bind:value={form.jurisdiction} {disabled} onchange={edited} onblur={touch('jurisdiction')}>
							{#each JURISDICTIONS as j (j)}<option value={j}>{j}</option>{/each}
						</select>
					</label>
					<label class="field">
						<span class="field__label">Total suspicious amount (USD) *</span>
						<input class="input" type="number" min="0" step="0.01" bind:value={form.amount} {disabled} oninput={edited} onblur={touch('amount')} />
						{#if err('amount')}<span class="field__error">Enter an amount greater than zero.</span>{/if}
					</label>
				</div>
				<div class="form-row">
					<label class="field">
						<span class="field__label">Activity start *</span>
						<input class="input" type="date" bind:value={form.activityStart} {disabled} oninput={edited} onblur={touch('activityStart')} />
					</label>
					<label class="field">
						<span class="field__label">Activity end *</span>
						<input class="input" type="date" bind:value={form.activityEnd} {disabled} oninput={edited} onblur={touch('activityEnd')} />
						{#if !disabled && errs['dateRange']}<span class="field__error">End date must be on or after the start date.</span>{/if}
					</label>
				</div>
				<div class="field">
					<span class="field__label">Typologies *</span>
					<div class="chips">
						{#each TYPOLOGIES as t (t)}
							<button type="button" class={['chip-toggle', form.typologies.includes(t) && 'is-active']} disabled={!editable} onclick={() => onToggle(t)}>{t}</button>
						{/each}
					</div>
					{#if err('typologies')}<span class="field__error">Select at least one typology.</span>{/if}
				</div>
			</section>

			<section class="card mt">
				<header class="card__header">
					<div><h2>Subjects</h2><p class="muted">Persons or entities involved in the activity</p></div>
					{#if editable}
						<button type="button" class="btn btn--secondary btn--sm" onclick={addSubject}><Icon name="plus" size={14} /> Add subject</button>
					{/if}
				</header>
				<div class="subject-list">
					{#each form.subjects as s, i (s)}
						<div class="subject-row">
							<label class="field">
								<span class="field__label">Name *</span>
								<input class="input" bind:value={s.name} {disabled} oninput={edited} onblur={() => (touchedNames[i] = true)} />
								{#if nameErr(i)}<span class="field__error">Name is required.</span>{/if}
							</label>
							<label class="field">
								<span class="field__label">Role</span>
								<select class="input" bind:value={s.role} {disabled} onchange={edited}>
									{#each SUBJECT_ROLES as r (r)}<option>{r}</option>{/each}
								</select>
							</label>
							<label class="field">
								<span class="field__label">ID / reference</span>
								<input class="input" bind:value={s.idNumber} {disabled} oninput={edited} />
							</label>
							{#if editable && form.subjects.length > 1}
								<button type="button" class="btn btn--ghost btn--icon" onclick={() => removeSubject(i)} aria-label="Remove subject"><Icon name="trash" size={16} /></button>
							{/if}
						</div>
					{/each}
				</div>
			</section>

			<section class="card mt">
				<header class="card__header">
					<div><h2>Narrative *</h2><p class="muted">Explain who, what, when, where, why and how.</p></div>
					<span class={['counter', length < MIN_NARRATIVE ? 'text-danger' : 'text-success']}>{length} / {MIN_NARRATIVE} min</span>
				</header>
				<textarea class="input narrative" rows="12" bind:value={form.narrative} {disabled} oninput={edited} onblur={touch('narrative')}></textarea>
				{#if err('narrative')}<span class="field__error">The narrative must be at least {MIN_NARRATIVE} characters.</span>{/if}
			</section>
		</form>

		<aside class="detail-grid__side">
			<section class="card">
				<h2 class="card__title">Filing checklist</h2>
				<ul class="checklist">
					{#each items as c (c.label)}
						<li class={[c.ok && 'is-ok']}><Icon name={c.ok ? 'check' : 'x'} size={14} /> {c.label}</li>
					{/each}
				</ul>
			</section>
			<section class="card">
				<h2 class="card__title">Narrative guide</h2>
				<ul class="guide-list">
					{#each NARRATIVE_PROMPTS as p (p)}<li>{p}</li>{/each}
				</ul>
			</section>
			<section class="card">
				<h2 class="card__title">Record</h2>
				<!-- Each term and its value on one line with nothing between, as the old template: the text reads
				     "Prepared byTom Becker", which the old e2e spec's getByText(/Prepared by Tom Becker/) relies on. -->
				<dl class="dl">
					<dt>Case</dt><dd><a class="link-strong" href={`/cases/${sar.caseId}`}>{sar.caseId}</a></dd>
					<dt>Customer</dt><dd><a class="link-strong" href={`/customers/${sar.customerId}`}>{sar.customerId}</a></dd>
					<dt>Prepared by</dt><dd>{sar.preparedBy}</dd>
					{#if sar.reviewer}<dt>Reviewer</dt><dd>{sar.reviewer}</dd>{/if}
					<dt>Last updated</dt><dd>{relativeTime(sar.updatedAt)}</dd>
				</dl>
			</section>
		</aside>
	</div>
{/if}
