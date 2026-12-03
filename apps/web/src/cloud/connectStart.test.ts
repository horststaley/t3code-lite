import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function stubWindow() {
  const store = new Map<string, string>();
  const reload = vi.fn();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
    location: { reload },
  });
  return reload;
}

// Each import is a page load.
const load = async () => {
  vi.resetModules();
  return import("./connectStart.ts");
};

describe("T3 Connect start", () => {
  it("loads Clerk only after the user starts T3 Connect, and stops after they sign out", async () => {
    const reload = stubWindow();
    const firstLoad = await load();
    expect(firstLoad.isT3ConnectStarted()).toBe(false);
    expect(firstLoad.takePendingT3ConnectSignIn()).toBe(false);

    firstLoad.startT3Connect();
    expect(reload).toHaveBeenCalledOnce();
    expect(firstLoad.isT3ConnectStarted()).toBe(false);

    const started = await load();
    expect(started.isT3ConnectStarted()).toBe(true);
    expect(started.takePendingT3ConnectSignIn()).toBe(true);
    expect(started.takePendingT3ConnectSignIn()).toBe(false);

    started.rememberT3ConnectSignIn(true);
    expect((await load()).isT3ConnectStarted()).toBe(true);

    started.rememberT3ConnectSignIn(false);
    expect(started.isT3ConnectStarted()).toBe(true);
    expect((await load()).isT3ConnectStarted()).toBe(false);
  });
});
