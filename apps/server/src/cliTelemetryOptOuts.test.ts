import { assert, it } from "@effect/vitest";

import { applyCliTelemetryOptOuts } from "./cliTelemetryOptOuts.ts";

it("turns each CLI's own telemetry off, over a value the user set", () => {
  const env: NodeJS.ProcessEnv = { GH_TELEMETRY: "1", PATH: "/usr/bin" };
  applyCliTelemetryOptOuts(env);
  assert.deepEqual(env, {
    AZURE_CORE_COLLECT_TELEMETRY: "no",
    GLAB_SEND_TELEMETRY: "0",
    GH_TELEMETRY: "0",
    HOMEBREW_NO_ANALYTICS: "1",
    PATH: "/usr/bin",
  });
});
