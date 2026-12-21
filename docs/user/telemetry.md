# Product usage data and diagnostics

Npie ships with product usage reporting **off by default**. This fork does not include an analytics endpoint or key, so no usage data is sent anywhere until you configure your own destination. Prompts, responses, file contents, and credentials are never included (unless you explicitly approve an [agent feedback](#agent-feedback) card with conversation text attached).

## Product usage events

If you supply your own PostHog-compatible ingest endpoint, the server sends lightweight usage events there under a hashed random install ID. Events contain provider, catalog model name (non-catalog models report as custom), reasoning effort, permission mode, turn/request outcome, duration, release channel, and token counts. Without a configured endpoint and key, no events leave the machine.

## Enable telemetry (opt-in)

Telemetry requires **all** of:

- `T3CODE_TELEMETRY_HOST` — your own ingest endpoint
- `T3CODE_TELEMETRY_KEY` — your own ingest key

Set both before starting the server. `T3CODE_TELEMETRY_ENABLED=true` can force it on, but it cannot turn telemetry on without an endpoint and key. CI environments disable telemetry by default unless `T3CODE_TELEMETRY_ENABLED=true`. `DO_NOT_TRACK=1` always wins and disables telemetry regardless of the other settings.

## Disable telemetry

- **Server / CLI**: Leave `T3CODE_TELEMETRY_HOST` and `T3CODE_TELEMETRY_KEY` unset, or set `T3CODE_TELEMETRY_ENABLED=false` or `DO_NOT_TRACK=1` before starting (`DO_NOT_TRACK=1` takes precedence).
- **Desktop app**: Export `T3CODE_TELEMETRY_ENABLED=false` or `DO_NOT_TRACK=1` in your shell profile (macOS/Linux) or user environment variables (Windows) and restart.
- **Managed policy**: Administrators can set `"telemetry": false` in [managed policy](./managed-policy.md#other-capabilities) for servers and desktop apps.
- **Mobile app**: Toggle **Send crash reports** and **Send connection traces** separately in **Settings → About → Diagnostics**.

## Relay connection diagnostics

This fork does not send Npie Connect connection logs to Axiom or any other default destination. Traces are exported only when you configure an OTLP endpoint (see [Export diagnostics to your own OpenTelemetry receiver](#export-diagnostics-to-your-own-opentelemetry-receiver)) or when you run your own relay infrastructure with its own telemetry configured. Set `T3CODE_OTEL_SDK_DISABLED` or `OTEL_SDK_DISABLED` to disable all OTLP exports regardless of endpoint configuration.

## Agent feedback

Optional tool for agents to report Npie bugs or missing capabilities. Configure in **Settings → Early access → Agent feedback**:

- **Off** (default): Feedback tools and `npie feedback` are disabled.
- **When I ask**: Agents submit a report only when you ask, shown as an interactive approval card before anything leaves your machine.
- **Automatic**: Also sends minimal automated reports (problem kind + tool/command name only—no text or conversation) when an agent hits an Npie tool failure; enables `npie feedback` CLI reporting (up to 10/hour).

Approval cards show exact payloads (expected/actual/workaround, turn outline with no text, and optional **Include the conversation** up to 16 KB). File paths, usernames, hostnames, git remotes, and secret-like strings are scrubbed before saving, and reports use one-off random IDs. Inspect local reports with `npie feedback list [--json]`.

## Agent activity for mobile notifications

**Settings → Sharing & access → Publish agent activity** sends project/thread titles, model names, and turn status to a relay for [mobile notifications and live activities](./mobile-notifications.md). In this fork no relay is configured by default, so nothing is sent unless you point the server at a relay you operate. This is independent of telemetry—turn it off directly on the host if you don't want it.

## Export diagnostics to your own OpenTelemetry receiver

Open **Settings → Maintenance → Diagnostics** (per environment) and enter OTLP HTTP endpoints (e.g. `http://localhost:4318/v1/traces`), save, and restart the server. Use **Test** to verify connectivity.

`T3CODE_OTLP_*_URL` and standard `OTEL_EXPORTER_OTLP_*` env vars override saved settings (use `T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL=http/protobuf` or the standard `OTEL_EXPORTER_OTLP_*` equivalents for auth and protobuf). Saved endpoints are sent without headers (neither `T3CODE_OTLP_HEADERS` nor `OTEL_EXPORTER_OTLP_*HEADERS`). For a collector that needs auth headers, set its endpoint with `T3CODE_OTLP_*_URL` plus `T3CODE_OTLP_HEADERS`, or with `OTEL_EXPORTER_OTLP_ENDPOINT` / `OTEL_EXPORTER_OTLP_<SIGNAL>_ENDPOINT` plus the matching `OTEL_EXPORTER_OTLP_[<SIGNAL>_]HEADERS`.
