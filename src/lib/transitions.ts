// The old app's Angular animations (risc-lab cba2465, src/app/shared/animations.ts) as Svelte transitions, with
// the same timings and curves. Use them as in:fade out:fade: Svelte tells a transition its direction only then.
import type { TransitionConfig } from 'svelte/transition';

/** An exact CSS cubic-bezier(x1, y1, x2, y2) easing. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
	const at = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
	return (x) => {
		if (x <= 0) return 0;
		if (x >= 1) return 1;
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (at(mid, x1, x2) < x) lo = mid;
			else hi = mid;
		}
		return at((lo + hi) / 2, y1, y2);
	};
}

const easeOut = cubicBezier(0, 0, 0.58, 1);
const easeIn = cubicBezier(0.42, 0, 1, 1);
const settle = cubicBezier(0.2, 0.8, 0.2, 1);

type Options = { direction?: 'in' | 'out' | 'both' };

/** Fades in over 150 ms (ease-out) and out over 120 ms (ease-in). */
export function fade(_node: Element, _params?: unknown, options: Options = {}): TransitionConfig {
	const out = options.direction === 'out';
	return { duration: out ? 120 : 150, easing: out ? easeIn : easeOut, css: (t) => `opacity: ${t}` };
}

/** Slides in from 24px to the right over 200 ms, and back out over 150 ms (ease-in), fading. */
export function slideIn(_node: Element, _params?: unknown, options: Options = {}): TransitionConfig {
	const out = options.direction === 'out';
	return {
		duration: out ? 150 : 200,
		easing: out ? easeIn : settle,
		css: (t, u) => `opacity: ${t}; transform: translateX(${u * 24}px)`
	};
}
