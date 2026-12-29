<script lang="ts">
	// The top bar of the reference's shell (risc-lab cba2465, src/app/layout/shell.component.html and
	// .ts): phone menu button, global search, theme toggle, notifications and the account menu. Every
	// menu closes on navigation and on a click outside it, as the old NavigationEnd handler and
	// appClickOutside did.
	import { onDestroy, onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { samePageCheck } from './same-page';
	import Avatar from '../components/Avatar.svelte';
	import { openPage } from './keep-place';
	import Icon from '../components/Icon.svelte';
	import { clickOutside } from '../actions';
	import { relativeTime } from '../format';
	import { CASE_STATUS_LABEL, ROLE_LABEL } from '../core/reference';
	import type { AppNotification, SearchResults } from '../core/models';
	import { auth } from '../core/services/auth.svelte';
	import { dashboard } from '../core/services/dashboard';

	interface Props {
		onToggleMenu: () => void;
	}

	let { onToggleMenu }: Props = $props();

	/** The old `debounceTime(250)` on the search box. */
	const SEARCH_DELAY_MS = 250;

	let dark = $state(document.documentElement.dataset['theme'] === 'dark');
	let userMenuOpen = $state(false);
	let notificationsOpen = $state(false);
	let searchOpen = $state(false);
	let searchTerm = $state('');
	let searchResults = $state<SearchResults | null>(null);
	let notifications = $state<AppNotification[]>([]);
	const unread = $derived(notifications.filter((n) => !n.read).length);
	const hasResults = $derived(!!searchResults && !!(searchResults.customers.length || searchResults.alerts.length || searchResults.cases.length));

	// The old search$ pipe: debounceTime(250), trim, distinctUntilChanged, switchMap (a newer query
	// cancels the older request), a failed search giving null. An empty or one-character query shows
	// nothing either way, so the old pipe's first, empty emission is not repeated here.
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let lastQuery: string | undefined;
	let searchRequest: AbortController | null = null;

	function runSearch(q: string): void {
		if (q === lastQuery) return;
		lastQuery = q;
		searchRequest?.abort();
		searchRequest = null;
		if (q.length < 2) {
			searchResults = null;
			return;
		}
		const request = new AbortController();
		searchRequest = request;
		dashboard.search(q, request.signal).then(
			(r) => {
				if (searchRequest === request) searchResults = r;
			},
			() => {
				if (searchRequest === request) searchResults = null;
			}
		);
	}

	function onSearch(term: string): void {
		searchTerm = term;
		searchOpen = true;
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => runSearch(term.trim()), SEARCH_DELAY_MS);
	}

	function toggleTheme(): void {
		dark = !dark;
		document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
		localStorage.setItem('riskguard.theme', dark ? 'dark' : 'light');
	}

	function openNotification(n: AppNotification): void {
		notificationsOpen = false;
		void openPage(n.link);
	}

	function markAllRead(): void {
		// A failed write is toasted by the request layer; the list stays as it was, as the old subscribe did.
		dashboard.markAllRead().then(
			(n) => (notifications = n),
			() => undefined
		);
	}

	onMount(() => {
		dashboard.notifications().then(
			(n) => (notifications = n),
			() => (notifications = [])
		);
	});

	const samePage = samePageCheck();
	afterNavigate((navigation) => {
		if (samePage(navigation)) return;
		searchOpen = false;
		userMenuOpen = false;
		notificationsOpen = false;
	});

	onDestroy(() => {
		clearTimeout(searchTimer);
		searchRequest?.abort();
	});
</script>

<header class="topbar">
	<button class="btn btn--ghost btn--icon topbar__menu" onclick={onToggleMenu} aria-label="Open menu"><Icon name="menu" /></button>

	<div class="global-search" use:clickOutside={() => (searchOpen = false)}>
		<Icon name="search" size={16} />
		<input
			type="search"
			placeholder="Search customers, alerts, cases…"
			value={searchTerm}
			oninput={(e) => onSearch(e.currentTarget.value)}
			onfocus={() => (searchOpen = true)}
			aria-label="Global search"
		/>
		{#if searchOpen && searchTerm.trim().length >= 2}
			<div class="dropdown dropdown--search">
				{#if !searchResults}
					<div class="dropdown__empty">Searching…</div>
				{:else if !hasResults}
					<div class="dropdown__empty">No matches for “{searchTerm}”</div>
				{:else}
					{#if searchResults.customers.length}
						<div class="dropdown__group">
							<span class="dropdown__title">Customers</span>
							{#each searchResults.customers as c (c.id)}
								<a href="/customers/{c.id}" class="dropdown__item">
									<Icon name="user" size={14} /><span>{c.name}</span><small>{c.id}</small>
								</a>
							{/each}
						</div>
					{/if}
					{#if searchResults.alerts.length}
						<div class="dropdown__group">
							<span class="dropdown__title">Alerts</span>
							{#each searchResults.alerts as a (a.id)}
								<a href="/alerts/{a.id}" class="dropdown__item">
									<Icon name="bell" size={14} /><span>{a.id} · {a.customerName}</span><small>{a.ruleCode}</small>
								</a>
							{/each}
						</div>
					{/if}
					{#if searchResults.cases.length}
						<div class="dropdown__group">
							<span class="dropdown__title">Cases</span>
							{#each searchResults.cases as c (c.id)}
								<a href="/cases/{c.id}" class="dropdown__item">
									<Icon name="folder" size={14} /><span>{c.id} · {c.customerName}</span><small>{CASE_STATUS_LABEL[c.status] ?? c.status}</small>
								</a>
							{/each}
						</div>
					{/if}
				{/if}
			</div>
		{/if}
	</div>

	<div class="topbar__actions">
		<button class="btn btn--ghost btn--icon" onclick={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
			<Icon name={dark ? 'sun' : 'moon'} />
		</button>

		<div class="topbar__menu-wrap" use:clickOutside={() => (notificationsOpen = false)}>
			<button class="btn btn--ghost btn--icon topbar__bell" onclick={() => (notificationsOpen = !notificationsOpen)} aria-label="Notifications">
				<Icon name="bell" />
				{#if unread}<span class="topbar__dot">{unread}</span>{/if}
			</button>
			{#if notificationsOpen}
				<div class="dropdown dropdown--right dropdown--wide">
					<div class="dropdown__header">
						<strong>Notifications</strong>
						<button class="btn btn--link btn--sm" onclick={markAllRead}>Mark all read</button>
					</div>
					{#each notifications as n (n.id)}
						<button class="dropdown__item dropdown__item--notification" class:is-unread={!n.read} onclick={() => openNotification(n)}>
							{#if !n.read}<span class="dropdown__unread"></span>{/if}
							<span>
								<strong>{n.title}</strong>
								<span class="muted">{n.message}</span>
								<small>{relativeTime(n.at)}</small>
							</span>
						</button>
					{/each}
					{#if !notifications.length}<div class="dropdown__empty">You're all caught up.</div>{/if}
				</div>
			{/if}
		</div>

		{#if auth.user}
			{@const user = auth.user}
			<div class="topbar__menu-wrap" use:clickOutside={() => (userMenuOpen = false)}>
				<button class="topbar__user" onclick={() => (userMenuOpen = !userMenuOpen)} aria-label="Account menu">
					<Avatar name={user.name} size={32} />
					<span class="topbar__user-text">
						<strong>{user.name}</strong>
						<small>{ROLE_LABEL[user.role] ?? user.role}</small>
					</span>
					<Icon name="chevron-down" size={14} />
				</button>
				{#if userMenuOpen}
					<div class="dropdown dropdown--right">
						<div class="dropdown__header dropdown__header--stack">
							<strong>{user.name}</strong>
							<span class="muted">{user.email}</span>
							<span class="muted">{user.team}</span>
						</div>
						<a class="dropdown__item" href="/alerts?assignee=me&status=open"><Icon name="bell" size={14} /> My open alerts</a>
						<a class="dropdown__item" href="/cases?assignee=me&status=active"><Icon name="folder" size={14} /> My active cases</a>
						<button class="dropdown__item" onclick={() => auth.logout()}><Icon name="logout" size={14} /> Sign out</button>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</header>
