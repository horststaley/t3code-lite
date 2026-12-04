/**
 * Forge CLIs' own update-check switches, set in the server's environment at start so every command
 * it runs inherits them. A value the user already set is kept. Provider CLIs get theirs per
 * instance; CLIs with no documented switch are listed under U3 in the outbound-connections audit.
 */
const CLI_UPDATE_CHECK_OPT_OUTS = {
  // Gitea's CLI `gt` (the Forgejo driver): asks gitea.com for new releases, at most daily.
  GITEA_CLI_NO_UPDATE_NOTIFIER: "1",
  // GitHub CLI: asks github.com for its own and its extensions' new releases, daily, on a terminal.
  GH_NO_UPDATE_NOTIFIER: "1",
  GH_NO_EXTENSION_UPDATE_NOTIFIER: "1",
  // GitLab CLI: asks gitlab.com for new releases, daily, terminal or not.
  GLAB_CHECK_UPDATE: "0",
} as const;

// Other names a CLI reads for the same switch; a value the user set under one keeps ours unset.
const ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {
  GLAB_CHECK_UPDATE: ["CHECK_UPDATE"],
};

export function applyCliUpdateCheckOptOuts(env: NodeJS.ProcessEnv): void {
  for (const [name, value] of Object.entries(CLI_UPDATE_CHECK_OPT_OUTS)) {
    const names = [name, ...(ALIASES[name] ?? [])];
    if (names.every((candidate) => env[candidate] === undefined)) env[name] = value;
  }
}
