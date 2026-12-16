// RISC-12 golden record: the old services' results (Assess, 392 inputs, risc-lab cba2465) and the
// two reference fixtures, byte-identical copies, checked by their git blob hashes.
import { createHash } from 'node:crypto';
import { vi } from 'vitest';
import oldRaw from './old.jsonl?raw';
import countriesRaw from './countries.json?raw';
import fxRaw from './fx-latest-usd.json?raw';
import { newAdapter } from './adapter-new';
import { flush, runScenarios, type Rec, type Section } from './scenarios';

/** git rev-parse of each file: old.jsonl at card/RISC-12 5ae4336, the fixtures at risc-lab cba2465. */
export const BLOBS = {
	'old.jsonl': { raw: oldRaw, blob: '94237d6546cdd2b9690b090414d5fdc453fb0f8e' },
	'countries.json': { raw: countriesRaw, blob: 'aba3c56aad00eee0ed31cfe643579d53408940d6' },
	'fx-latest-usd.json': { raw: fxRaw, blob: '0b1b56f70f81a41b9d61bf1f28690a047b2738e2' }
};

export function gitBlobHash(source: string): string {
	const body = Buffer.from(source, 'utf8');
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

const PREFIX: Record<Section, string> = { toast: 'toast.', confirm: 'confirm.', ref: 'ref.' };

export function oldRecords(section: Section): Rec[] {
	return oldRaw
		.split('\n')
		.filter((l) => l.trim())
		.map((l) => JSON.parse(l) as Rec)
		.filter((r) => r.id.startsWith(PREFIX[section]));
}

/** Waits for a reference-data promise, moving fake time on in 50 ms steps, at most 20 s. */
async function settleOnFakeTimers<T>(p: Promise<T>): Promise<T> {
	let done = false;
	p.then(
		() => (done = true),
		() => (done = true)
	);
	await flush();
	for (let i = 0; !done && i < 400; i++) await vi.advanceTimersByTimeAsync(50);
	return done ? p : (Promise.resolve({ error: 'did not settle within 20 s of fake time' }) as Promise<T>);
}

/** Runs one section on the new side. Returns the records by id, or the error that stopped the run. */
export async function newRecords(section: Section): Promise<Map<string, Rec> | Error> {
	try {
		const adapter = await newAdapter();
		if (section === 'ref') vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
		try {
			const recs = await runScenarios(adapter, {
				sections: [section],
				countriesFixture: JSON.parse(countriesRaw),
				fxFixture: JSON.parse(fxRaw),
				settle: section === 'ref' ? settleOnFakeTimers : (p) => p
			});
			// Through JSON, as the old side's record was written.
			return new Map(recs.map((r) => [r.id, JSON.parse(JSON.stringify(r)) as Rec]));
		} finally {
			vi.useRealTimers();
		}
	} catch (e) {
		return e instanceof Error ? e : new Error(String(e));
	}
}
