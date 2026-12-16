// RISC-19 AC3 and AC4: the pagination draws the old app-pagination (fixture lines 137-175) and behaves as it did:
// page and page size changes go to the page that uses it (old outputs pageChange and pageSizeChange).
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Pagination } from '#lib';
import { classes, iconOf, tags, text } from '../../test-helpers/ui';

async function draw(props: Record<string, unknown> = {}) {
	const { container } = await render(Pagination, props);
	const host = container.querySelector('app-pagination');
	const box = host?.querySelector(':scope > div');
	const controls = box?.querySelector(':scope > .pagination__controls');
	const [select, prev, pageText, next] = Array.from(controls?.children ?? []) as HTMLElement[];
	return {
		host,
		box,
		controls,
		summary: box?.querySelector(':scope > .pagination__summary'),
		select: select as HTMLSelectElement | undefined,
		prev: prev as HTMLButtonElement | undefined,
		pageText,
		next: next as HTMLButtonElement | undefined
	};
}

describe('Pagination', () => {
	it('AC3 draws nothing with no rows (total 0, the default)', async () => {
		const { host } = await draw();
		expect(host).toBeTruthy();
		expect(host?.childElementCount).toBe(0);
	});

	it('AC3 draws the old markup: summary, page size select, previous, page, next', async () => {
		const { host, box, controls, summary, select, prev, pageText, next } = await draw({ page: 2, pageSize: 20, total: 1234 });
		expect(tags(host)).toEqual(['div']);
		expect(classes(box)).toEqual(['pagination']);
		expect(tags(box)).toEqual(['span', 'div']);
		expect(classes(summary)).toEqual(['pagination__summary']);
		expect(summary?.textContent).toBe('21–40 of 1,234');
		expect(classes(controls)).toEqual(['pagination__controls']);
		expect(tags(controls)).toEqual(['select', 'button', 'span', 'button']);

		expect(classes(select)).toEqual(['input', 'input--sm']);
		expect(select?.getAttribute('aria-label')).toBe('Rows per page');
		expect(Array.from(select?.options ?? [], (o) => [o.getAttribute('value'), text(o)])).toEqual([
			['10', '10 / page'],
			['20', '20 / page'],
			['50', '50 / page'],
			['100', '100 / page']
		]);
		expect(select?.value).toBe('20');

		for (const [button, label, icon] of [
			[prev, 'Previous page', 'chevron-left'],
			[next, 'Next page', 'chevron-right']
		] as const) {
			expect(classes(button)).toEqual(['btn', 'btn--ghost', 'btn--icon']);
			expect(button?.getAttribute('aria-label')).toBe(label);
			expect(button?.disabled).toBe(false);
			expect(tags(button)).toEqual(['app-icon']);
			expect(iconOf(button?.firstElementChild)).toEqual({ name: icon, size: '18' });
		}
		expect(classes(pageText)).toEqual(['pagination__page']);
		expect(text(pageText)).toBe('Page 2 / 62');
	});

	it('AC3 defaults: 20 rows a page from the sizes 10, 20, 50, 100; one page disables both buttons', async () => {
		const { summary, select, prev, pageText, next } = await draw({ total: 5 });
		expect(summary?.textContent).toBe('1–5 of 5');
		expect(select?.value).toBe('20');
		expect(text(pageText)).toBe('Page 1 / 1');
		expect(prev?.disabled).toBe(true);
		expect(next?.disabled).toBe(true);
	});

	it('AC3 takes other page sizes', async () => {
		const { select } = await draw({ total: 30, pageSize: 25, sizes: [25, 75] });
		expect(Array.from(select?.options ?? [], (o) => o.value)).toEqual(['25', '75']);
		expect(select?.value).toBe('25');
	});

	it('AC4 the summary on the last page ends at the total; next is disabled there', async () => {
		const { summary, prev, pageText, next } = await draw({ page: 62, pageSize: 20, total: 1234 });
		expect(summary?.textContent).toBe('1221–1234 of 1,234');
		expect(text(pageText)).toBe('Page 62 / 62');
		expect(prev?.disabled).toBe(false);
		expect(next?.disabled).toBe(true);
	});

	it('AC4 previous and next ask for the page before and after', async () => {
		const onpagechange = vi.fn();
		const { prev, next } = await draw({ page: 3, pageSize: 10, total: 100, onpagechange });
		next?.click();
		expect(onpagechange).toHaveBeenLastCalledWith(4);
		prev?.click();
		expect(onpagechange).toHaveBeenLastCalledWith(2);
		expect(onpagechange).toHaveBeenCalledTimes(2);
	});

	it('AC4 choosing a page size asks for it, as a number', async () => {
		const onpagesizechange = vi.fn();
		const { select } = await draw({ total: 500, onpagesizechange });
		await userEvent.selectOptions(select as HTMLSelectElement, '50');
		expect(onpagesizechange).toHaveBeenCalledTimes(1);
		expect(onpagesizechange).toHaveBeenCalledWith(50);
	});

	it('AC3 keeps a class given by the page', async () => {
		const { host } = await draw({ total: 5, class: 'mt' });
		expect(classes(host)).toEqual(['mt']);
	});
});
