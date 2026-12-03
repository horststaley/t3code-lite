/**
 * Forge CLIs' own update-check switches, set in the server's environment at start so every command
 * it runs inherits them. A value the user already set is kept. Provider CLIs get theirs per
 * instance; CLIs with no documented switch are listed under U3 in the outbound-connections audit.
 */
const CLI_UPDATE_CHECK_OPT_OUTS = {
  // Gitea's CLI `gt` (the Forgejo driver): asks gitea.com for new releases, at most daily.
  GITEA_CLI_NO_UPDATE_NOTIFIER: "1",
} as const;

export function applyCliUpdateCheckOptOuts(env: NodeJS.ProcessEnv): void {
  for (const [name, value] of Object.entries(CLI_UPDATE_CHECK_OPT_OUTS)) {
    if (env[name] === undefined) env[name] = value;
  }
}
