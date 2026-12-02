/**
 * Each CLI's own switch for the usage data it sends by itself. The server sets them in its
 * environment at start, so every command it runs inherits them, Git included: gh can be Git's
 * credential helper.
 */
export const CLI_TELEMETRY_OPT_OUTS = {
  // Azure CLI: usage data to Microsoft.
  AZURE_CORE_COLLECT_TELEMETRY: "no",
  // GitLab CLI: command usage events to the GitLab host.
  GLAB_SEND_TELEMETRY: "0",
  // GitHub CLI: usage and auth refresh events. Takes precedence over DO_NOT_TRACK.
  GH_TELEMETRY: "0",
  // Homebrew: analytics for `brew info` and `brew upgrade`.
  HOMEBREW_NO_ANALYTICS: "1",
} as const;

export function applyCliTelemetryOptOuts(env: NodeJS.ProcessEnv): void {
  Object.assign(env, CLI_TELEMETRY_OPT_OUTS);
}
