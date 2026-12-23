// RISC-60 AC4, the backtest's dropped request at zero mock latency (added in Build after Verify's second send-back:
// with latency 0 the new page toasted "Action failed" twice where the old one never did). The old fake back end
// (risc-lab cba2465, core/mock/fake-backend.interceptor.ts) answered every request through `timer(latency)`, so even
// at latency 0 the answer came on a later task; the editor's forkJoin (features/rules/rule-editor.component.ts)
// unsubscribed the other request when one failed, clearing its timer, so the other never reached the mock and never
// toasted. These tests run at latency 0, the setting the harness uses and the one Verify found the fault at.
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { mockDb } from "../../lib/core/http/api";
import { ApiError, MockApi } from "../../lib/core/reference";
import { confirm } from "../../lib/core/services/confirm.svelte";
import { toast } from "../../lib/core/services/toast.svelte";
import { button, fresh, norm, settle, until } from "./harness.svelte";

vi.mock(
  "$app/navigation",
  async () => (await import("./stand-ins.svelte")).navigation,
);
vi.mock("$app/state", async () => ({
  page: (await import("./stand-ins.svelte")).page,
}));

import Page from "../../routes/(app)/rules/[id]/+page.svelte";

afterEach(() => {
  confirm.resolve(false);
  vi.restoreAllMocks();
});

const runBacktest = (c: HTMLElement) => button(c, /^(Run backtest|Running…)$/)!;
const isBacktest = (method: unknown, path: unknown) =>
  method === "POST" && /^\/api\/rules\/[^/]+\/backtest$/.test(String(path));

async function open(id = "R001"): Promise<HTMLElement> {
  await fresh(id);
  const c = (await render(Page)).container;
  await until(
    () => c.querySelector('input[type="number"]') && runBacktest(c),
    "the rule editor",
  );
  return c;
}

/** Waits for "Backtest failed", then long enough for a late second request to have toasted too. */
async function failed(errors: {
  mock: { calls: unknown[][] };
}): Promise<string[]> {
  await until(
    () => errors.mock.calls.some(([title]) => title === "Backtest failed"),
    "the backtest failure",
  );
  await new Promise((r) => setTimeout(r, 100));
  await settle();
  return errors.mock.calls.map(([title]) => String(title));
}

describe("AC4 at zero mock latency, a failed backtest request drops the other, as the old forkJoin", () => {
  for (const run of [1, 2, 3]) {
    it(`AC4 latency 0, both requests forced to fail: one "Action failed" and one "Backtest failed" (run ${run})`, async () => {
      const c = await open("R001");
      const errors = vi.spyOn(toast, "error");
      mockDb.settings = {
        minLatency: 0,
        maxLatency: 0,
        failureRate: 1,
        persist: false,
      };
      runBacktest(c).click();
      expect(await failed(errors)).toEqual([
        "Action failed",
        "Backtest failed",
      ]);
      expect(norm(runBacktest(c).textContent)).toBe("Run backtest");
    });
  }

  it("AC4 latency 0, the first request fails: the other never reaches the mock back end", async () => {
    const c = await open("R001");
    const errors = vi.spyOn(toast, "error");
    const real = MockApi.prototype.handle;
    let backtests = 0;
    const handle = vi
      .spyOn(MockApi.prototype, "handle")
      .mockImplementation(function (
        this: InstanceType<typeof MockApi>,
        ...args
      ) {
        if (isBacktest(args[0], args[1]) && ++backtests === 1)
          throw new (
            ApiError as unknown as new (s: number, m: string) => Error
          )(500, "Backtest engine down");
        return real.apply(this, args);
      });
    runBacktest(c).click();
    expect(await failed(errors)).toEqual(["Action failed", "Backtest failed"]);
    expect(
      handle.mock.calls.filter(([method, path]) => isBacktest(method, path)),
    ).toHaveLength(1);
    expect(c.querySelector("table tbody tr")).toBeNull();
  });

  it("AC4 latency 0, neither request fails: both answer and the comparison shows", async () => {
    const c = await open("R001");
    const handle = vi.spyOn(MockApi.prototype, "handle");
    runBacktest(c).click();
    await until(
      () => c.querySelector("table tbody tr"),
      "the backtest comparison",
    );
    expect(
      handle.mock.calls.filter(([method, path]) => isBacktest(method, path)),
    ).toHaveLength(2);
  });
});
