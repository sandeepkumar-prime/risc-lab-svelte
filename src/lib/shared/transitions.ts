// The reference's Angular animations (shared/animations.ts) as Svelte transitions, with the same
// durations and curves (RISC-12):
//   fade:    in 150 ms ease-out, out 120 ms ease-in (opacity)
//   slideIn: in 200 ms cubic-bezier(.2,.8,.2,1), out 150 ms ease-in (opacity, 24 px from the right)
import type { TransitionConfig } from 'svelte/transition';

/** A CSS cubic-bezier timing function as an easing function of progress, 0 to 1. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
	const curve = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
	return (x: number) => {
		if (x <= 0) return 0;
		if (x >= 1) return 1;
		// x(s) rises monotonically for control points inside [0, 1], so bisection finds s.
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (curve(x1, x2, mid) < x) lo = mid;
			else hi = mid;
		}
		return curve(y1, y2, (lo + hi) / 2);
	};
}

const easeOut = cubicBezier(0, 0, 0.58, 1);
const easeIn = cubicBezier(0.42, 0, 1, 1);
const slideCurve = cubicBezier(0.2, 0.8, 0.2, 1);
const SLIDE_PX = 24;

const fadeCss = (t: number) => `opacity: ${t}`;
const slideCss = (t: number, u: number) => `opacity: ${t}; transform: translateX(${u * SLIDE_PX}px)`;

export const fadeIn = (_node: Element): TransitionConfig => ({ duration: 150, easing: easeOut, css: fadeCss });
export const fadeOut = (_node: Element): TransitionConfig => ({ duration: 120, easing: easeIn, css: fadeCss });
// slideIn also works as out:slideIn, since Svelte passes the direction as the third argument (RISC-19).
// With no direction it is the in-transition, as before.
export const slideIn = (
	_node: Element,
	_params?: unknown,
	options: { direction?: 'in' | 'out' | 'both' } = {}
): TransitionConfig =>
	options.direction === 'out'
		? { duration: 150, easing: easeIn, css: slideCss }
		: { duration: 200, easing: slideCurve, css: slideCss };
export const slideOut = (node: Element): TransitionConfig => slideIn(node, undefined, { direction: 'out' });
