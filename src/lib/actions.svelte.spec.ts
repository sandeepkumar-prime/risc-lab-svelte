// RISC-19 AC4: click-outside and autofocus behave as the old directives did (risc-lab cba2465,
// src/app/shared/directives/directives.ts): click-outside fires only for a click outside its element, autofocus
// focuses its element once it is on the page (the old directive did it in a setTimeout(0) after the view was drawn).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { autofocus, clickOutside } from './actions';

afterEach(() => {
	document.body.replaceChildren();
});

function place(markup: string): HTMLElement {
	const holder = document.createElement('div');
	holder.innerHTML = markup;
	document.body.appendChild(holder);
	return holder;
}

describe('clickOutside', () => {
	it('AC4 fires for a click outside the element, not for one on it or inside it', () => {
		const page = place('<div id="menu"><button id="inside">x</button></div><button id="outside">y</button>');
		const menu = page.querySelector('#menu') as HTMLElement;
		const callback = vi.fn();
		const action = clickOutside(menu, callback);
		(page.querySelector('#inside') as HTMLElement).click();
		menu.click();
		expect(callback).not.toHaveBeenCalled();
		(page.querySelector('#outside') as HTMLElement).click();
		expect(callback).toHaveBeenCalledTimes(1);
		document.body.click();
		expect(callback).toHaveBeenCalledTimes(2);
		action?.destroy?.();
	});

	it('AC4 stops listening once the element is gone', () => {
		const page = place('<div id="menu"></div><button id="outside">y</button>');
		const callback = vi.fn();
		const action = clickOutside(page.querySelector('#menu') as HTMLElement, callback);
		action?.destroy?.();
		(page.querySelector('#outside') as HTMLElement).click();
		expect(callback).not.toHaveBeenCalled();
	});
});

describe('autofocus', () => {
	it('AC4 focuses the element once it is on the page', async () => {
		const page = place('<input id="other"><input id="field">');
		(page.querySelector('#other') as HTMLInputElement).focus();
		const field = page.querySelector('#field') as HTMLInputElement;
		autofocus(field);
		await new Promise((r) => setTimeout(r, 0));
		await new Promise((r) => setTimeout(r, 0));
		expect(document.activeElement).toBe(field);
	});
});
