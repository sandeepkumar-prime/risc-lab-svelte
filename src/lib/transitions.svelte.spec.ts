// RISC-19 AC4: the fade and slide-in transitions keep the old Angular animations' timings, curves and offset
// (risc-lab cba2465, src/app/shared/animations.ts):
//   fade    :enter opacity 0 -> 1, 150ms ease-out;  :leave -> opacity 0, 120ms ease-in
//   slideIn :enter opacity 0, translateX(24px) -> none, 200ms cubic-bezier(.2,.8,.2,1);
//           :leave -> opacity 0, translateX(24px), 150ms ease-in
// CSS's ease-out is cubic-bezier(0, 0, .58, 1) and ease-in cubic-bezier(.42, 0, 1, 1).
import { describe, expect, it } from 'vitest';
import { fade, slideIn } from './transitions';

// An independent cubic-bezier, solved by bisection, to compare the transitions' easing with.
function bezier(x1: number, y1: number, x2: number, y2: number) {
	const at = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
	return (x: number) => {
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 60; i++) {
			const mid = (lo + hi) / 2;
			if (at(mid, x1, x2) < x) lo = mid;
			else hi = mid;
		}
		return at((lo + hi) / 2, y1, y2);
	};
}
const EASE_OUT = bezier(0, 0, 0.58, 1);
const EASE_IN = bezier(0.42, 0, 1, 1);
const OLD_CURVE = bezier(0.2, 0.8, 0.2, 1);

type Config = { duration?: number; delay?: number; easing?: (t: number) => number; css?: (t: number, u: number) => string };

function config(fn: typeof fade, direction: 'in' | 'out'): Config {
	const node = document.createElement('div');
	document.body.appendChild(node);
	const c = fn(node, undefined, { direction }) as Config | (() => Config);
	return typeof c === 'function' ? c() : c;
}

function expectCurve(easing: ((t: number) => number) | undefined, curve: (x: number) => number) {
	expect(easing).toBeTypeOf('function');
	for (const x of [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9]) expect(easing?.(x), `at ${x}`).toBeCloseTo(curve(x), 3);
	expect(easing?.(0)).toBeCloseTo(0, 6);
	expect(easing?.(1)).toBeCloseTo(1, 6);
}

/** The opacity and the horizontal offset (px) a css() string gives. */
function styleOf(css: string | undefined) {
	const probe = document.createElement('div');
	probe.style.cssText = css ?? '';
	const m = /translateX\((-?[\d.]+)px\)/.exec(probe.style.transform);
	return { opacity: Number(probe.style.opacity === '' ? 1 : probe.style.opacity), x: m ? Number(m[1]) : 0 };
}

describe('fade', () => {
	it('AC4 fades in over 150 ms, ease-out', () => {
		const c = config(fade, 'in');
		expect(c.duration).toBe(150);
		expect(c.delay ?? 0).toBe(0);
		expectCurve(c.easing, EASE_OUT);
		expect(styleOf(c.css?.(0, 1)).opacity).toBe(0);
		expect(styleOf(c.css?.(0.5, 0.5)).opacity).toBeCloseTo(0.5, 3);
		expect(styleOf(c.css?.(1, 0)).opacity).toBe(1);
	});

	it('AC4 fades out over 120 ms, ease-in', () => {
		const c = config(fade, 'out');
		expect(c.duration).toBe(120);
		expect(c.delay ?? 0).toBe(0);
		expectCurve(c.easing, EASE_IN);
		expect(styleOf(c.css?.(0, 1)).opacity).toBe(0);
		expect(styleOf(c.css?.(1, 0)).opacity).toBe(1);
	});
});

describe('slideIn', () => {
	it('AC4 slides in from 24px to the right over 200 ms on the old curve, fading in', () => {
		const c = config(slideIn, 'in');
		expect(c.duration).toBe(200);
		expect(c.delay ?? 0).toBe(0);
		expectCurve(c.easing, OLD_CURVE);
		expect(styleOf(c.css?.(0, 1))).toEqual({ opacity: 0, x: 24 });
		const mid = styleOf(c.css?.(0.5, 0.5));
		expect(mid.opacity).toBeCloseTo(0.5, 3);
		expect(mid.x).toBeCloseTo(12, 3);
		expect(styleOf(c.css?.(1, 0))).toEqual({ opacity: 1, x: 0 });
	});

	it('AC4 slides out to 24px to the right over 150 ms, ease-in, fading out', () => {
		const c = config(slideIn, 'out');
		expect(c.duration).toBe(150);
		expect(c.delay ?? 0).toBe(0);
		expectCurve(c.easing, EASE_IN);
		expect(styleOf(c.css?.(0, 1))).toEqual({ opacity: 0, x: 24 });
		expect(styleOf(c.css?.(1, 0))).toEqual({ opacity: 1, x: 0 });
	});
});
