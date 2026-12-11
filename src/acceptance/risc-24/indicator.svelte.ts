// RISC-24 test helper: makes a loading indicator inside an effect root (as the shell's component
// would) and records when its `visible` changes, stepping Vitest's fake clock one millisecond at a time.
import { vi } from 'vitest';
import { flushSync } from 'svelte';
import type { LoadingIndicator, LoadingModule } from './modules';
import { need } from './modules';

export type Change = [time: number, visible: boolean];

export class IndicatorProbe {
	private indicator: LoadingIndicator | null = null;
	private cleanup: (() => void) | null = null;
	readonly changes: Change[] = [];
	private last = false;

	constructor(private readonly l: LoadingModule) {}

	/** Creates the indicator now, as the shell does when it appears. */
	create(): void {
		const create = need(this.l.createLoadingIndicator, 'createLoadingIndicator');
		this.cleanup = $effect.root(() => {
			this.indicator = create();
		});
		flushSync();
	}

	/** Reads `visible` and notes a change at the fake clock's time. */
	sample(): void {
		flushSync();
		const visible = this.indicator?.visible ?? false;
		if (visible !== this.last) {
			this.changes.push([Date.now(), visible]);
			this.last = visible;
		}
	}

	/** Advances the fake clock to `until` ms, one millisecond at a time, sampling after each. */
	async runUntil(until: number): Promise<void> {
		this.sample();
		while (Date.now() < until) {
			await vi.advanceTimersByTimeAsync(1);
			this.sample();
		}
	}

	destroy(): void {
		this.cleanup?.();
		this.cleanup = null;
		this.indicator = null;
	}
}

/** Puts RISC-11's shared count back to zero between patterns. */
export function resetCount(l: LoadingModule): void {
	for (let i = 0; i < 1000 && l.loading.active > 0; i++) l.loading.stop();
}
