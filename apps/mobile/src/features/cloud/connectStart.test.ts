import { afterEach, describe, expect, it, vi } from "vite-plus/test";

const secureStore = vi.hoisted(() => new Map<string, string>());

vi.mock("expo-secure-store", () => ({
  getItem: (key: string) => secureStore.get(key) ?? null,
  setItem: (key: string, value: string) => secureStore.set(key, value),
}));
vi.mock("./publicConfig", () => ({ hasCloudBuildConfig: () => true }));

afterEach(() => {
  secureStore.clear();
  vi.resetModules();
});

// Each import is an app launch.
const launch = async () => {
  vi.resetModules();
  return import("./connectStart");
};

describe("T3 Connect start", () => {
  it("loads Clerk once the user starts T3 Connect, and at launch only after a sign-in", async () => {
    const first = await launch();
    expect(first.hasCloudPublicConfig()).toBe(false);

    const listener = vi.fn();
    first.subscribeT3ConnectStarted(listener);
    first.startT3Connect();
    expect(listener).toHaveBeenCalledOnce();
    expect(first.hasCloudPublicConfig()).toBe(true);
    expect(first.takePendingT3ConnectSignIn()).toBe(true);
    expect(first.takePendingT3ConnectSignIn()).toBe(false);
    expect((await launch()).hasCloudPublicConfig()).toBe(true);

    first.rememberT3ConnectSignIn(false);
    expect(first.hasCloudPublicConfig()).toBe(true);
    expect((await launch()).hasCloudPublicConfig()).toBe(false);
  });
});
