import type { ProviderInstanceEnvironment } from "@t3tools/contracts";
import { stripAppImageRuntimeEnv } from "@t3tools/shared/appImageRuntimeEnv";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Effect from "effect/Effect";

import { expandHomeVariable } from "./pathExpansion.ts";

/**
 * Each provider CLI's documented switch for its own update check, since T3 Code offers provider
 * updates itself. A value in the inherited or configured environment wins.
 */
export const PROVIDER_UPDATE_CHECK_OPT_OUTS = {
  // Claude Code: background updates. `claude update` still works.
  DISABLE_AUTOUPDATER: "1",
  OPENCODE_DISABLE_AUTOUPDATE: "true",
  // Pi: the latest-version request to pi.dev.
  PI_SKIP_VERSION_CHECK: "1",
  // Kiro CLI: background updates (documented for Windows).
  KIRO_NO_AUTO_UPDATE: "1",
} as const;

export const mergeProviderInstanceEnvironment = Effect.fn(function* (
  environment: ProviderInstanceEnvironment | undefined,
  baseEnv: NodeJS.ProcessEnv = process.env,
  options: { readonly updateCheckOptOuts?: boolean } = {},
) {
  const windows = (yield* HostProcess.Platform) === "win32";
  // Commands the agent runs inherit this env; the AppImage mount's libraries would shadow the system's.
  const inherited = stripAppImageRuntimeEnv(baseEnv);
  // Windows reads names without regard to case, so any spelling there is the user's own switch.
  const inheritedNames = new Set(
    Object.keys(inherited).map((name) => (windows ? name.toUpperCase() : name)),
  );
  const hostEnv: NodeJS.ProcessEnv = {
    ...(options.updateCheckOptOuts === false
      ? {}
      : Object.fromEntries(
          Object.entries(PROVIDER_UPDATE_CHECK_OPT_OUTS).filter(
            ([name]) => !inheritedNames.has(name),
          ),
        )),
    ...inherited,
  };
  if (!environment || environment.length === 0) {
    return hostEnv;
  }

  const home = yield* HostProcess.HomeDirectory;
  const next: NodeJS.ProcessEnv = { ...hostEnv };
  for (const variable of environment) {
    // An unresolved secret reference carries no value; the registry resolves it for the provider.
    if (typeof variable.value !== "string") continue;
    // Windows reads names without regard to case, and a child gets the first spelling in sort
    // order. Upper case sorts first, so the configured value wins even where a spawn merges the
    // parent environment back in.
    const name = windows ? variable.name.toUpperCase() : variable.name;
    if (windows) {
      for (const inherited of Object.keys(next)) {
        if (inherited.toUpperCase() === name) delete next[inherited];
      }
    }
    next[name] = expandHomeVariable(name, variable.value, home);
  }
  return next;
});
