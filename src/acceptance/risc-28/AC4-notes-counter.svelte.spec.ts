// RISC-28 AC4: the old counter is {{ draft.length }}/2000, the length of the text as typed, spaces at its ends
// included; only the text passed on adding is trimmed (blind review, 2026-12-15, finding 3).
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import type { Component } from 'svelte';
import { text } from '../../test-helpers/ui';
import { NOTES_PATH, component } from './modules';

let Notes: Component<any>;

beforeAll(async () => {
	Notes = await component(NOTES_PATH);
});

describe('AC4 Notes: the counter counts the text as typed', () => {
	it('AC4 the counter includes spaces and new lines at the ends of the text', async () => {
		const { container } = await render(Notes, { notes: [] });
		const textarea = container.querySelector('app-notes textarea') as HTMLTextAreaElement;
		const counter = container.querySelector('app-notes .notes__actions > span');
		await userEvent.fill(textarea, '  Wire from  ');
		expect(text(counter)).toBe('13/2000');
		await userEvent.fill(textarea, '\n ab \n');
		expect(text(counter)).toBe('6/2000');
		await userEvent.fill(textarea, '   ');
		expect(text(counter)).toBe('3/2000');
	});
});
