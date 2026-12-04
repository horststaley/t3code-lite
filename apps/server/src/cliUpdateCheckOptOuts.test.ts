import { assert, it } from "@effect/vitest";

import { applyCliUpdateCheckOptOuts } from "./cliUpdateCheckOptOuts.ts";

it("turns each forge CLI's own update check off unless the user set it", () => {
  const env: NodeJS.ProcessEnv = { PATH: "/usr/bin" };
  applyCliUpdateCheckOptOuts(env);
  assert.deepEqual(env, {
    GITEA_CLI_NO_UPDATE_NOTIFIER: "1",
    GH_NO_UPDATE_NOTIFIER: "1",
    GH_NO_EXTENSION_UPDATE_NOTIFIER: "1",
    GLAB_CHECK_UPDATE: "0",
    PATH: "/usr/bin",
  });

  const userEnv: NodeJS.ProcessEnv = {
    GITEA_CLI_NO_UPDATE_NOTIFIER: "0",
    GH_NO_UPDATE_NOTIFIER: "",
    GLAB_CHECK_UPDATE: "true",
  };
  applyCliUpdateCheckOptOuts(userEnv);
  assert.deepEqual(userEnv, {
    GITEA_CLI_NO_UPDATE_NOTIFIER: "0",
    GH_NO_UPDATE_NOTIFIER: "",
    GH_NO_EXTENSION_UPDATE_NOTIFIER: "1",
    GLAB_CHECK_UPDATE: "true",
  });
});

it("keeps glab's update check as the user set it under its other name", () => {
  const env: NodeJS.ProcessEnv = { CHECK_UPDATE: "true" };
  applyCliUpdateCheckOptOuts(env);
  assert.equal(env.GLAB_CHECK_UPDATE, undefined);
});
