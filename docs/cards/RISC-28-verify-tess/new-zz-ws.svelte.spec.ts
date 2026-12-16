// Tess, RISC-28 Verify: do the whitespace text nodes the new components add draw anything under the app's stylesheet?
// Renders each, then compares the visible text and every element's box with and without those nodes.
import { it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import '../app.css';
import Timeline from '../lib/components/Timeline.svelte';
import Notes from '../lib/components/Notes.svelte';
import { SBS } from './zz-sbs-inputs';
import { emit } from './zz-ser';

function boxes(root: Element) {
	return Array.from(root.querySelectorAll('*')).map((e) => {
		const r = e.getBoundingClientRect();
		return [e.tagName, Math.round(r.x * 10), Math.round(r.y * 10), Math.round(r.width * 10), Math.round(r.height * 10)].join(',');
	});
}
async function check(name: string, host: HTMLElement, out: any[]) {
	await tick();
	const t1 = host.innerText;
	const b1 = boxes(host);
	const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
	const ws: Text[] = [];
	while (walker.nextNode()) {
		const n = walker.currentNode as Text;
		if (/^\s*$/.test(n.data) && n.parentElement?.tagName !== 'TEXTAREA') ws.push(n);
	}
	ws.forEach((n) => n.remove());
	const t2 = host.innerText;
	const b2 = boxes(host);
	out.push({ name, removed: ws.length, sameText: t1 === t2, sameBoxes: JSON.stringify(b1) === JSON.stringify(b2), t1: t1.slice(0, 200), t2: t2.slice(0, 200) });
}

it('whitespace', async () => {
	const out: any[] = [];
	for (const [name, events] of Object.entries(SBS.timelines) as any) {
		const r = await render(Timeline, { props: { events } });
		await check(`timeline ${name}`, r.container as HTMLElement, out);
		r.unmount();
	}
	for (const [name, notes] of Object.entries(SBS.noteLists) as any) {
		for (const readonly of [false, true]) {
			const r = await render(Notes, { props: { notes, readonly, busy: name === 'ties' } });
			await check(`notes ${name} ro=${readonly}`, r.container as HTMLElement, out);
			r.unmount();
		}
	}
	emit('ws', out);
});
