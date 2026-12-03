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
    expect(firstLoad.takePendingT3ConnectSignInFor(false)).toBe(false);

    expect(firstLoad.startT3Connect()).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(firstLoad.isT3ConnectStarted()).toBe(false);

    const started = await load();
    expect(started.isT3ConnectStarted()).toBe(true);
    expect(started.takePendingT3ConnectSignInFor(false)).toBe(true);
    expect(started.takePendingT3ConnectSignInFor(false)).toBe(false);
    // Clerk confirms no account before the sign-in, and a browser sign-in redirects before Clerk
    // reports the account: neither ends the start on this page.
    started.rememberT3ConnectSignIn(false);

    const signedIn = await load();
    expect(signedIn.isT3ConnectStarted()).toBe(true);
    signedIn.rememberT3ConnectSignIn(true);
    expect((await load()).isT3ConnectStarted()).toBe(true);

    signedIn.forgetT3ConnectSignIn();
    expect(signedIn.isT3ConnectStarted()).toBe(true);
    expect((await load()).isT3ConnectStarted()).toBe(false);
  });

  it("stops loading Clerk after a page that never signed in", async () => {
    stubWindow();
    (await load()).startT3Connect();
    const cancelled = await load();
    cancelled.takePendingT3ConnectSignInFor(false);
    cancelled.rememberT3ConnectSignIn(false);

    const later = await load();
    expect(later.isT3ConnectStarted()).toBe(true);
    later.rememberT3ConnectSignIn(false);
    expect((await load()).isT3ConnectStarted()).toBe(false);
  });

  it("keeps Clerk for the return from a sign-in opened after a sign-out on the same page", async () => {
    stubWindow();
    (await load()).startT3Connect();
    await load();
    const signedIn = await load();
    signedIn.rememberT3ConnectSignIn(true);
    signedIn.forgetT3ConnectSignIn();
    // The configured Sign in button re-arms the start before Clerk's sign-in redirects away.
    signedIn.rememberT3ConnectSignIn(true);
    expect((await load()).isT3ConnectStarted()).toBe(true);
  });

  it("drops the sign-in request when Clerk restores a session, so a later sign-out opens nothing", async () => {
    stubWindow();
    (await load()).startT3Connect();
    const restored = await load();
    expect(restored.takePendingT3ConnectSignInFor(true)).toBe(false);
    expect(restored.takePendingT3ConnectSignInFor(false)).toBe(false);
  });

  it("reports a start that storage can't keep, without reloading", async () => {
    const reload = stubWindow();
    window.localStorage.setItem = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    const page = await load();

    expect(page.startT3Connect()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect((await load()).isT3ConnectStarted()).toBe(false);
  });
});
