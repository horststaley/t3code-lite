# Telemetry and diagnostics

t3-lite collects no telemetry. Its server, desktop app, web app, and mobile app send no usage events, crash reports, connection traces, or agent feedback reports, and there is no setting or environment variable that turns any of it back on. Some tools and libraries t3-lite runs send their own; see [Tools t3-lite runs](#tools-t3-lite-runs).

What was removed:

- **Product usage events.** The server no longer sends events to `ingest.t3.codes`, and clients no longer send install or device IDs with their connections. `T3CODE_TELEMETRY_ENABLED` does nothing.
- **T3 Connect connection traces.** No client exports relay traces to a hosted collector. The mobile **Send connection traces** switch is gone.
- **Mobile crash reports.** The app no longer reports errors or startup timings, and the **Send crash reports** switch is gone.
- **Agent feedback.** Agents have no `t3_feedback` tool, the `t3 feedback` command is gone, and **Settings → Labs → Agent feedback** is gone. Threads that hold a past feedback card still open; the card is no longer shown.

## Data left on your machine

Removing telemetry did not delete what earlier versions stored. t3-lite no longer reads any of it, and you can delete it:

- The `anonymous-id` file in the server's state folder.
- The browser's `t3code:analytics-device-id` local storage entry, and the mobile app's `t3code.analytics.device-id` secure storage entry.
- The agent feedback tables in the server database, and the `agentFeedback` server setting.

A [managed policy](./managed-policy.md) that sets `limits.telemetry` still loads; the value is ignored.

## Tools t3-lite runs

Some command-line tools the server runs send their own usage data. The server turns that off for every command it starts, and its integrated terminals and agent shells inherit the same settings. If you set one of these variables yourself, your value is kept:

| Variable                          | Tool                                                            | What it stops                                     |
| --------------------------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| `AZURE_CORE_COLLECT_TELEMETRY=no` | Azure CLI (`az`)                                                | Usage data sent to Microsoft                      |
| `GLAB_SEND_TELEMETRY=0`           | GitLab CLI (`glab`)                                             | Usage events sent to your GitLab host             |
| `GH_TELEMETRY=0`                  | GitHub CLI (`gh`), also when Git uses it as a credential helper | Usage and sign-in refresh events                  |
| `HOMEBREW_NO_ANALYTICS=1`         | Homebrew (`brew`)                                               | Analytics for provider version checks and updates |

The sign-in components (Clerk) run with their telemetry off.

Two have no setting to turn their reporting off:

- `cloudflared`, which T3 Connect runs for its tunnel, reports its own errors to Sentry.
- The Cursor SDK, which runs only for a Cursor provider you set up with your own API key, carries Cursor's analytics and a Statsig client.

## Export diagnostics to your own OpenTelemetry receiver

Logs, traces, and metrics stay on your machine unless you send them to a receiver you choose. Open **Settings → Maintenance → Diagnostics** (per environment) and enter OTLP HTTP endpoints (e.g. `http://localhost:4318/v1/traces`), save, and restart the server. Use **Test** to verify connectivity.

`T3CODE_OTLP_*_URL` and standard `OTEL_EXPORTER_OTLP_*` env vars override saved settings (use `T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL=http/protobuf` or the standard `OTEL_EXPORTER_OTLP_*` equivalents for auth and protobuf).

## Agent activity for mobile notifications

**Settings → Sharing & access → Publish agent activity** sends project/thread titles, model names, and turn status to the T3 Connect relay for [mobile notifications and live activities](./mobile-notifications.md). This is a T3 Connect feature, not telemetry; turn it off on the host if you don't want it.
