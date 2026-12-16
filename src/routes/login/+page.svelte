<script lang="ts">
	// The sign-in page, ported from the reference's features/auth/login.component.{ts,html} (RISC-11):
	// same markup, classes, texts and personas. Angular's reactive form becomes two fields with the
	// same rules (required and Angular's email pattern; required and at least 6 characters), shown
	// once a field was left or a submit was tried.
	import { goto } from '$app/navigation';
	import { Avatar, Icon } from '#lib';
	import { errorMessage } from '../../lib/core/http/api';
	import type { Role } from '../../lib/core/models';
	import { auth } from '../../lib/core/services/auth.svelte';
	import { DEMO_PASSWORD, ROLE_LABEL } from '../../lib/core/reference';
	import type { PageProps } from './$types';

	interface DemoAccount {
		name: string;
		email: string;
		role: Role;
		blurb: string;
	}

	const demoAccounts: DemoAccount[] = [
		{ name: 'Priya Sharma', email: 'priya.sharma@riskguard.demo', role: 'analyst', blurb: 'Triage alerts, screen names, escalate to cases' },
		{ name: 'Mei Lin', email: 'mei.lin@riskguard.demo', role: 'investigator', blurb: 'Work cases, gather evidence, draft SARs' },
		{ name: 'Sarah Whitfield', email: 'sarah.whitfield@riskguard.demo', role: 'compliance_officer', blurb: 'Approve & file SARs, tune detection rules' },
		{ name: 'Arjun Mehta', email: 'arjun.mehta@riskguard.demo', role: 'admin', blurb: 'Manage users, audit trail and mock backend' }
	];

	// Angular's Validators.email pattern.
	const EMAIL =
		/^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

	let { data }: PageProps = $props();

	let email = $state('');
	let password = $state('');
	let touched = $state({ email: false, password: false });
	let submitting = $state(false);
	let error = $state('');

	const emailInvalid = $derived(!email || !EMAIL.test(email));
	const passwordInvalid = $derived(password.length < 6);

	function useDemo(account: DemoAccount): void {
		email = account.email;
		password = DEMO_PASSWORD;
		submit();
	}

	function submit(event?: SubmitEvent): void {
		event?.preventDefault();
		if (emailInvalid || passwordInvalid) {
			touched = { email: true, password: true };
			return;
		}
		submitting = true;
		error = '';
		auth.login(email, password).then(
			() => goto(data.returnUrl),
			(err: unknown) => {
				error = errorMessage(err);
				submitting = false;
			}
		);
	}
</script>

<svelte:head>
	<title>Sign in · RiskGuard</title>
</svelte:head>

<div class="login">
	<section class="login__hero">
		<div class="login__brand">
			<span class="brand-mark brand-mark--lg"><Icon name="shield" size={26} stroke={2.4} /></span>
			<span>RiskGuard</span>
		</div>
		<h1>Financial crime compliance, in one workspace.</h1>
		<p>Transaction monitoring, case investigation, KYC risk profiling, sanctions screening and regulatory reporting – unified for AML teams.</p>
		<ul class="login__features">
			<li><Icon name="bell" /> Rule-driven transaction monitoring with alert triage</li>
			<li><Icon name="folder" /> Case management with four-eyes review workflow</li>
			<li><Icon name="shield-check" /> Fuzzy watchlist screening (OFAC, UN, EU, HMT, PEP)</li>
			<li><Icon name="file" /> SAR drafting, approval and e-filing</li>
		</ul>
		<p class="login__disclaimer">Demo environment · all customers, transactions and watchlist entries are synthetic.</p>
	</section>

	<section class="login__panel">
		<form class="login__card" onsubmit={submit} novalidate>
			<h2>Sign in</h2>
			<p class="muted">Use one of the demo personas below, or sign in manually with password <code>demo123</code>.</p>

			{#if data.expired}
				<div class="banner banner--warning"><Icon name="clock" size={16} /> Your session expired. Please sign in again.</div>
			{/if}
			{#if error}
				<div class="banner banner--danger" role="alert"><Icon name="alert" size={16} /> {error}</div>
			{/if}

			<label class="field">
				<span class="field__label">Work email</span>
				<input
					class="input"
					type="email"
					bind:value={email}
					onblur={() => (touched.email = true)}
					autocomplete="username"
					placeholder="name@riskguard.demo"
				/>
				{#if touched.email && emailInvalid}
					<span class="field__error">Enter a valid email address.</span>
				{/if}
			</label>
			<label class="field">
				<span class="field__label">Password</span>
				<input
					class="input"
					type="password"
					bind:value={password}
					onblur={() => (touched.password = true)}
					autocomplete="current-password"
				/>
				{#if touched.password && passwordInvalid}
					<span class="field__error">Password must be at least 6 characters.</span>
				{/if}
			</label>
			<button class="btn btn--primary btn--block" type="submit" disabled={submitting}>
				<Icon name="lock" size={16} />
				{submitting ? 'Signing in…' : 'Sign in'}
			</button>

			<div class="login__divider"><span>or continue as</span></div>
			<div class="login__personas">
				{#each demoAccounts as a (a.email)}
					<button type="button" class="persona" onclick={() => useDemo(a)} disabled={submitting}>
						<Avatar name={a.name} size={36} />
						<span class="persona__text">
							<strong>{a.name}</strong>
							<span class="persona__role">{ROLE_LABEL[a.role]}</span>
							<small>{a.blurb}</small>
						</span>
						<Icon name="chevron-right" size={16} />
					</button>
				{/each}
			</div>
		</form>
	</section>
</div>
