// Tess, RISC-28 Verify: canonical DOM serialisation, the same file on both sides.
// Dropped: comments, Angular's own markers (_ngcontent-*, _nghost-*, ng-reflect-*, ng-version). Svelte's scoping
// classes (svelte-*) are dropped from class lists and counted, so they can be reported.
export const masked = { svelteClasses: 0 };
export function ser(node: Node): any {
	if (node.nodeType === 3) return { x: node.textContent };
	if (node.nodeType !== 1) return null;
	const el = node as Element;
	const a: Record<string, string> = {};
	for (const at of Array.from(el.attributes)) {
		const n = at.name;
		if (n.startsWith('_ngcontent') || n.startsWith('_nghost') || n.startsWith('ng-reflect') || n === 'ng-version') continue;
		if (n === 'class') {
			const toks = at.value.split(/\s+/).filter(Boolean);
			const kept = toks.filter((t) => !/^svelte-/.test(t));
			masked.svelteClasses += toks.length - kept.length;
			if (kept.length) a[n] = kept.sort().join(' ');
			continue;
		}
		a[n] = at.value;
	}
	const sorted: Record<string, string> = {};
	for (const k of Object.keys(a).sort()) sorted[k] = a[k];
	const c = Array.from(el.childNodes).map(ser).filter((v) => v !== null);
	return { t: el.tagName.toLowerCase(), a: sorted, c };
}
export function serAll(root: Element): any[] {
	return Array.from(root.childNodes).map(ser).filter((v) => v !== null);
}
export function emit(key: string, value: unknown) {
	const json = JSON.stringify(value === undefined ? '__undefined__' : value);
	const b64 = btoa(unescape(encodeURIComponent(json)));
	for (let i = 0; i < b64.length; i += 4000) console.log(`SBS|${key}|${i / 4000}|${Math.ceil(b64.length / 4000)}|${b64.slice(i, i + 4000)}`);
}
