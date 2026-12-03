import { afterEach, expect, it, vi } from "vite-plus/test";

const clerk = vi.hoisted(() => ({ status: "ready", openSignIn: vi.fn() }));
const retryClerkLoad = vi.hoisted(() => vi.fn());
vi.mock("@clerk/react", () => ({ useClerk: () => clerk }));
vi.mock("./clerkLoadFailure", () => ({ retryClerkLoad }));

afterEach(() => {
  clerk.status = "ready";
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

// A page Clerk loaded on, signed out since, with no start or sign-in request left in storage.
function stubSignedOutPage() {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
    location: { href: "https://app.example.test/settings/access", reload: vi.fn() },
  });
}

const nextPageStarted = async () => {
  vi.resetModules();
  return (await import("../../cloud/connectStart.ts")).isT3ConnectStarted();
};

it("keeps Clerk for the page a sign-in opened after a sign-out returns to", async () => {
  stubSignedOutPage();
  const { useT3ConnectAuthPrompt } = await import("./useT3ConnectAuthPrompt.tsx");

  useT3ConnectAuthPrompt().openAuthPrompt();

  expect(clerk.openSignIn).toHaveBeenCalledOnce();
  expect(await nextPageStarted()).toBe(true);
});

it("retries a failed Clerk load instead, without starting T3 Connect", async () => {
  stubSignedOutPage();
  clerk.status = "error";
  const { useT3ConnectAuthPrompt } = await import("./useT3ConnectAuthPrompt.tsx");

  useT3ConnectAuthPrompt().openAuthPrompt();

  expect(retryClerkLoad).toHaveBeenCalledOnce();
  expect(clerk.openSignIn).not.toHaveBeenCalled();
  expect(await nextPageStarted()).toBe(false);
});
