# Product analytics

V3 Studio has no product analytics. The server's analytics delivery, the install and device IDs, the
agent feedback reports, and relay tracing to a hosted collector were removed, along with the
`T3CODE_TELEMETRY_ENABLED` switch. Don't add code that sends data about use, errors, crashes,
performance, or the machine off the machine without the user asking for it to go there.

What stays is local: logs, traces, and metrics kept on the machine, and OTLP export to a receiver the
user configures (see [Observability](../operations/04_observability.md)). The server also sets each
CLI's own telemetry opt-out for the commands it runs
([`cliTelemetryOptOuts.ts`](../../apps/server/src/cliTelemetryOptOuts.ts)).

Stored data from earlier versions that is still decoded but unused:

- `feedback_request` turn items and the agent feedback tables, so older threads and databases still
  load. Clients skip the items.
- The `agentFeedback` server setting and the managed policy `limits.telemetry` key, so older
  settings and policy files still load.

See [Telemetry and diagnostics](../user/telemetry.md) for the user-facing summary.
