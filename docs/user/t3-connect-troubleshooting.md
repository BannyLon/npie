# Relay connection troubleshooting

This fork has no hosted relay service. These steps apply when you point the server at a relay you operate yourself (`T3CODE_RELAY_URL`). A relayed connection passes through four stages:

1. **This device** reaches your relay over the internet.
2. **Your relay** verifies the link to the host.
3. **The host's tunnel** (`cloudflared`) forwards the request to the host.
4. **Npie on the host** answers.

When a connection fails, open **Settings → Environments**, select the environment, and choose **Details**—the first failed stage identifies the cause below. On the host itself, run `npie connect status` or check **Settings → Sharing & access**. For a direct LAN/Tailscale connection, skip the relay stages below and check the route instead.

## The host's tunnel is offline

The relay could not reach the host's tunnel (host is asleep/offline, Npie isn't running, or outbound port 7844 is blocked).

1. Confirm the host is awake and running Npie.
2. Run `npie connect status` on the host.
3. If the host was offline for 7+ days on an older version, start and update Npie on the host to recreate its tunnel.

## Port 7844 is blocked on the host

`cloudflared` connects outbound to Cloudflare on **TCP and UDP port 7844** (normal web traffic still works when 7844 is blocked).

- **Tailscale exit node**: Run `tailscale set --exit-node=` on the host or allow outbound 7844 on the exit node.
- **Work VPN / firewall**: Allow outbound TCP/UDP 7844, or bypass the relay by adding a direct Tailscale route ([Reach one machine several ways](./remote-access.md#reach-one-machine-several-ways)).

## The tunnel works, but Npie does not answer

The tunnel is up, but Npie didn't respond on `127.0.0.1` (crashed, starting up, port changed, or `T3CODE_HOST` bound only a non-loopback IP).

Restart Npie on the host (`npie service restart` for a background service) and run `npie connect status`.

## The relay address does not resolve or answer

The host's relay address failed DNS, TLS, connection, or timed out.

1. Confirm the host is online and run `npie connect status`.
2. If only the host fails, check DNS/VPN/proxy (stale DNS caches clear in ~30 minutes).
3. If the address no longer points to this host, re-link it: toggle the relay connection off and on in **Settings → Sharing & access**, or run `npie connect link` and restart the server.

## This device can't reach the relay

The issue is on the client device's network:

1. Check for captive portals or dead Wi-Fi.
2. Temporarily disable VPNs, firewalls, ad blockers, or DNS filters (on iPhone, test turning off Wi-Fi **Connectivity Assist**).
3. Try another network or add a direct Tailscale route ([Reach one machine several ways](./remote-access.md#reach-one-machine-several-ways)).

## Sign-in, account, or link problems

- **Different account**: Sign in to the same the relay account on both sides (on host: `npie connect logout && npie connect`).
- **the relay disabled on host**: Turn on **Settings → Sharing & access → the relay** or run `npie connect`.
- **Link not yet applied**: Restart Npie on the host (`npie service restart` or restart desktop app).
- **Expired session**: Sign out of the relay and sign back in.
- **Waiting for device approval**: Approve the displayed code from an existing device or run `npie auth connect-device approve <code>` on the host ([Approve new devices](./remote-access.md#approve-new-devices)).
- **Machine limit reached**: Deregister an unused host or [link a paid Npie Chat account](./remote-access.md#more-machines-with-npie-chat), then restart the host.

## The clock is off

the relay uses short-lived signed proofs. Enable automatic date and time on both the host and client device, then retry.

## The host runs an older Npie

Update Npie on the host machine ([Updating Npie](./updating.md)).

## the relay returned an error

| Error                                            | Fix                                                                                                                           |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `environment_link_limit_exceeded` / tunnel limit | Deregister an unused host or link a paid Npie Chat account, then restart the host.                                            |
| `auth_invalid` / `invalid_bearer`                | Run `npie connect login` (or `npie connect logout && npie connect`), then restart the server.                                 |
| Expired or invalid link proof                    | Sync system clock, update Npie, and restart.                                                                                  |
| HTTP 403 (unrecognized)                          | If device approval is on, update the client and approve it; otherwise check proxies/firewalls and save any Cloudflare Ray ID. |
| HTTP 408, 429, or 5xx                            | Temporary—wait a few minutes for automatic retry.                                                                             |

After fixing a permanent error, restart the host (`npie service restart` or restart `npie serve`). If Npie stops when SSH disconnects, see [background-service troubleshooting](./background-service.md#troubleshooting).

## Report a problem

Open an issue on [GitHub](https://github.com/BannyLon/npie/issues) with:

- **Copy diagnostics** from the environment's **Details**
- Output of `npie connect status` on the host
- Trace ID (if shown)
- `~/.npie/userdata/logs/relay-client.ndjson` (tunnel tokens are already stripped)
