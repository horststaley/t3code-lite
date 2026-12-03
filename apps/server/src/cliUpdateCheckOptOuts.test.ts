import { assert, it } from "@effect/vitest";

import { applyCliUpdateCheckOptOuts } from "./cliUpdateCheckOptOuts.ts";

it("turns each forge CLI's own update check off unless the user set it", () => {
  const env: NodeJS.ProcessEnv = { PATH: "/usr/bin" };
  applyCliUpdateCheckOptOuts(env);
  assert.deepEqual(env, { GITEA_CLI_NO_UPDATE_NOTIFIER: "1", PATH: "/usr/bin" });

  const userEnv: NodeJS.ProcessEnv = { GITEA_CLI_NO_UPDATE_NOTIFIER: "0" };
  applyCliUpdateCheckOptOuts(userEnv);
  assert.deepEqual(userEnv, { GITEA_CLI_NO_UPDATE_NOTIFIER: "0" });
});
