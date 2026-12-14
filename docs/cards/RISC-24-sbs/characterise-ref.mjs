// Record what the reference LoadingService emits for each scenario, in virtual time (rxjs TestScheduler).
// Usage: node --experimental-strip-types characterise-ref.mjs <folder with loading.service.ref.ts and node_modules/rxjs 7.8.2>
// Prints JSON: per scenario, the emissions [time, value] and the bar's visible changes [time, shown].
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scenarios } from './scenarios.mjs';

const dir = process.argv[2];
const require = createRequire(join(dir, 'x.js'));
const { TestScheduler } = require('rxjs/testing');
const rxjsVersion = require('rxjs/package.json').version;
const { LoadingService } = await import(pathToFileURL(join(dir, 'loading.service.ref.ts')).href);

const out = { rxjs: rxjsVersion, scenarios: {} };
for (const [name, events] of Object.entries(scenarios)) {
  const scheduler = new TestScheduler(() => {});
  const emissions = [];
  scheduler.run(() => {
    const svc = new LoadingService();
    const subscribe = () => svc.loading$.subscribe(v => emissions.push([scheduler.now(), v]));
    if (!events.some(e => e[1] === 'subscribe')) subscribe();
    for (const [t, what] of events) {
      scheduler.schedule(() => (what === 'subscribe' ? subscribe() : svc[what]()), t);
    }
  });
  // The async pipe starts at null (no bar); the bar shows while the last value is true.
  const visible = [];
  let shown = false;
  for (const [t, v] of emissions) {
    if (!!v !== shown) {
      shown = !!v;
      visible.push([t, shown]);
    }
  }
  out.scenarios[name] = { emissions, visible };
}
console.log(JSON.stringify(out, null, 1));
