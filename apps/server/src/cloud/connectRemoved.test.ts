import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { makeCli } from "../binCli.ts";
import * as ManagedLimits from "../policy/managedLimits.ts";
import * as ManagedPolicy from "../policy/ManagedPolicy.ts";
import { cloudCliOAuthConfig, hasCloudPublicConfig, relayUrlConfig } from "./publicConfig.ts";

// V3 Studio has no T3 Connect: nothing a user sets turns it on (GEN-33).
const connectSettings = ConfigProvider.layer(
  ConfigProvider.fromEnv({
    env: {
      T3CODE_RELAY_URL: "https://relay.example.test",
      T3CODE_CLERK_PUBLISHABLE_KEY: "pk_test_Y2xlcmsuZXhhbXBsZS50ZXN0JA",
      T3CODE_CLERK_CLI_OAUTH_CLIENT_ID: "client",
    },
  }),
);

it.effect("reads no relay URL or Clerk sign-in, even with T3 Connect's settings set", () =>
  Effect.gen(function* () {
    assert.isFalse(hasCloudPublicConfig);
    const relayUrl = yield* relayUrlConfig.pipe(Effect.flip);
    assert.include(relayUrl.message, "V3 Studio has no T3 Connect");
    const signIn = yield* cloudCliOAuthConfig.pipe(Effect.flip);
    assert.include(signIn.message, "V3 Studio has no T3 Connect");
  }).pipe(Effect.provide(connectSettings)),
);

it.effect("refuses T3 Connect in the running server's policy", () =>
  Effect.gen(function* () {
    const policy = yield* ManagedPolicy.ManagedPolicy;
    assert.isFalse(ManagedLimits.allowsConnect(policy));
  }).pipe(Effect.provide(ManagedPolicy.layer.pipe(Layer.provide(NodeServices.layer)))),
);

it("has no connect command", () => {
  const names = (
    makeCli() as unknown as {
      subcommands: ReadonlyArray<{ commands: ReadonlyArray<{ readonly name: string }> }>;
    }
  ).subcommands.flatMap((group) => group.commands.map((command) => command.name));
  assert.include(names, "pair");
  assert.notInclude(names, "connect");
});
