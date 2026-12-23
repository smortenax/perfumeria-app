import { describe, expect, it, vi } from "vitest";
import { watchNewVersion } from "./new-version";

function setup(controller: object | null) {
  const on: Record<string, () => void> = {};
  const update = vi.fn(() => Promise.resolve());
  const addEventListener = (name: string, f: () => void) => void (on[name] = f);
  const page = { visibilityState: "visible", addEventListener };
  let tick = () => {};
  const watch = watchNewVersion({ controller, ready: Promise.resolve({ update }), addEventListener } as never, page as never, (f) => (tick = f));
  return { on, update, page, watch, tick: () => tick() };
}

describe("a new version of the app (V3-146)", () => {
  it("says so when a new worker takes over an app that was already installed", () => {
    const { on, watch } = setup({});
    const heard = vi.fn();
    watch.subscribe(heard);
    expect(watch.isReady()).toBe(false);
    on.controllerchange();
    expect(watch.isReady()).toBe(true);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("the first visit is not a new version, but a later change is", () => {
    const { on, watch } = setup(null);
    on.controllerchange();
    expect(watch.isReady()).toBe(false);
    on.controllerchange();
    expect(watch.isReady()).toBe(true);
  });

  it("asks when you come back to the app and from time to time, and no network is not an error", async () => {
    const { on, update, page, tick } = setup({});
    update.mockRejectedValueOnce(new Error("offline"));
    on.visibilitychange();
    await Promise.resolve();
    page.visibilityState = "hidden";
    on.visibilitychange();
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(1);
    tick();
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(2);
  });
});
