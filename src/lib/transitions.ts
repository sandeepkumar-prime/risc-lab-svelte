// The old app's Angular animations (risc-lab cba2465, src/app/shared/animations.ts) as Svelte transitions, with
// the same timings and curves. Use them as in:fade out:fade: Svelte tells a transition its direction only then.
// One copy of each: cubicBezier, slideIn and the fade timings live in ./shared/transitions (RISC-12).
import type { TransitionConfig } from 'svelte/transition';
import { fadeIn, fadeOut } from './shared/transitions';

export { cubicBezier, slideIn } from './shared/transitions';

type Options = { direction?: 'in' | 'out' | 'both' };

/** Fades in over 150 ms (ease-out) and out over 120 ms (ease-in). */
export function fade(node: Element, _params?: unknown, options: Options = {}): TransitionConfig {
	return options.direction === 'out' ? fadeOut(node) : fadeIn(node);
}
