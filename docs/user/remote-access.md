# Remote access

Drive Npie from a phone client you build yourself, a local browser, or another desktop app while your agents run on a host computer or server. The host must stay awake and running while you work.

## Connect / relay (upstream T3 service)

The hosted Connect/relay feature and its paid tiers are operated by upstream T3 Code, not by this fork. This fork ships the client code so it can be built and pointed at a relay you operate yourself (`T3CODE_RELAY_URL`), but it does not provide an account service. Do not assume an account on `app.t3.codes` is an Npie service.

- **Desktop host**: Open **Settings → Sharing & access** to configure a relay you control (closing the desktop app's last window stops its local server—use the [background service](./background-service.md) for unattended access).
- **CLI / headless host**: `npie up` still supports local/LAN/Tailscale setup. `npie connect`/`npie up --connect` require an upstream T3 account and relay.
- **Other devices**: Pair using the direct pairing URL described below, or a relay you operate.

### Approve new devices

When a relay is configured, turn on **Require approval for new devices** in **Settings → Sharing & access** on the host so new devices must present a short code (valid 10 minutes) that you approve from an existing device or via `npie auth connect-device approve <code>`. Revoke devices anytime in **Settings → Sharing & access** or `npie auth connect-device revoke <code>`.

## Pair over a LAN or private network

- **Desktop host**: Enable **Settings → Sharing & access → Network access** (restarts desktop) and create a one-time pairing link.
- **CLI host**: Run `npie up --lan` (background service) or `npie serve --lan` (foreground), then run `npie pair` to generate a QR code / pairing URL. Open that URL in a browser or a self-built mobile client.
- **Browser client**: Open the local web app (`http://<host>:<port>`). For plain HTTP on a LAN, use the direct pairing URL; for HTTPS use Tailscale HTTPS or a reverse proxy you control. `app.t3.codes` is the upstream T3 hosted client, not an Npie service. For custom CAs on Android, install the CA certificate in Android security settings.
- **Session lifetime**: Paired devices stay signed in while active; sessions unused for 30 days must re-pair.

### Encrypt and restrict remote sessions (E2EE)

Two independent switches live with each saved environment in **Settings → Sharing & access → [your environment]** (they require access-management permission):

1. **Only private transports** (`remoteTransportPolicy: private-e2ee-only`) — accepts remote connections only from loopback/SSH and Tailscale. Tunnels, proxies, and plain LAN addresses are refused. Default: **off** (`any`).
2. **End-to-end encryption** (`e2eeMode`) — encrypts the WebSocket session itself with an Ed25519 host identity, an X25519 ephemeral handshake, HKDF-SHA256, and XChaCha20-Poly1305 records. Values: `off` (default), `prefer` (encrypt with clients that support it), `require` (refuse clients without E2EE). The settings page shows the host's current fingerprint.

**Fingerprint handling.** Clients pin the host fingerprint when pairing. If the fingerprint changes—because the host key was rotated, the server data directory was replaced, or an attacker substituted a server—a client that expects the old key fails the handshake with `E2EE_IDENTITY_MISMATCH` and disconnects. Do not blindly re-pair: verify the new fingerprint out of band (for example, read it from the host's Settings page over a trusted local session). Rotating the host key (`ServerE2eeIdentity.rotate`) intentionally forces clients to re-verify it; turning E2EE off and back on also requires re-pairing.

### Reach one machine several ways

A host can have multiple routes (LAN, Tailscale, VPN, public URL, SSH, Npie Connect). Npie automatically learns LAN and Tailscale routes when network access is enabled, connects over the fastest working route, and switches back to higher-priority routes when you return home. On Android, connections follow the saved order. For example, placing LAN and Tailscale above Npie Connect gives both direct routes time to respond before the app tries the relay. Reorder or add routes in **Settings → Environments** (**Add route**).

### Tailscale HTTPS

Join both devices to a tailnet with [MagicDNS and HTTPS certificates](https://tailscale.com/docs/how-to/set-up-https-certificates) enabled (on Linux, grant [operator permission](https://tailscale.com/docs/reference/troubleshooting/linux/linux-operator-permission)).

- **Desktop**: Enable **Settings → Sharing & access → Tailscale HTTPS**.
- **CLI**: Run `npie serve --tailscale-serve` or `npie pair --tailscale` (use `--tailscale-serve-port` if 443 is taken; remove with `tailscale serve --https=443 --set-path=/ off`).

### Balance new threads across machines

On web and desktop with 2+ connected machines, enable **Settings → Environments → Load balancing** (per client) to auto-select a host for new threads in shared projects. Set each machine to **Prefer**, **Normal**, **Less often**, or **Manual only**.

## Desktop-managed SSH

In the desktop app, open **Settings → Environments → Add environment → SSH** and enter a host or SSH alias (e.g. `user@example.com`). Npie downloads its runtime to `~/.t3/runtime` on the Linux or Apple Silicon macOS host, starts or reuses a server, and manages port forwarding automatically.

- Provider CLIs must be on a non-interactive login shell's `PATH` (check with `ssh user@example.com 'sh -lc "command -v claude codex"'`).
- For 2FA/Duo hosts on macOS/Linux, enable SSH `ControlMaster` in `~/.ssh/config` and open a terminal SSH session first.
- Revoke unused SSH sessions in **Settings → Sharing & access** or `npie auth session revoke <id>`.

## Browser on a remote environment

Browser tabs belong to the host environment so you and your agents share them from any device.

- **Streaming & local loading**: Web and mobile stream tabs from the host. In the desktop app, tabs you open for a remote environment load locally while routing `localhost` requests to the host over the **preview tunnel** (so element picker and annotations work locally).
- **Port forwarding (desktop)**: Forward any remote host port to your local `localhost` via the thread's **Servers** list or **Forwarded ports** in the command palette (`Cmd/Ctrl-click` forwards and opens in your browser).
- **Open on this device (mobile)**: Tap **Open on this device** on a streamed `localhost` tab or long-press a `localhost` link in chat for native touch scrolling.
- **Disable preview tunnel**: Turn off **Settings → Sharing & access → Preview tunnel** on the host (or via [managed policy](./managed-policy.md#other-capabilities)) to disable port forwarding and **Open on this device** (streamed tabs continue working).
- **Take control**: Click **Take control** before typing into an agent's tab, and release control when done.
- **Local servers**: Npie lists listening ports from your terminals and agents as `http://localhost:<port>` (set a script's **Preview URL** for HTTPS or subpaths). Disable discovery with `T3CODE_PORT_DISCOVERY=0`.

### Browser host setup

The first server browser tab downloads ~120 MB headless Chromium (shared with [HTML renders](./html-renders.md)). On Ubuntu 23.10+ or minimal Linux containers, run the one-time setup command on the host:

```sh
sudo npie browser setup
```

This installs an AppArmor profile for Chrome's sandbox plus missing libraries and fonts. Never run the Npie server as root (Chrome's sandbox rejects root); if sandboxing is impossible on your host, set `T3CODE_SERVER_BROWSER_SANDBOX=0` in the server environment and restart.

## Link another environment

Link two Npie machines (beta) so agents on one can launch, message, delegate to, and manage threads on the other.

1. Enable **Settings → Early access → Linked environments** on **both** machines (or `"linkedEnvironmentsEnabled": true` in `userdata/settings.json`).
2. On the source machine, open **Settings → Environments → Linked environments → Link** (or drag from one machine's `+` to another on the Environments map, or run `npie environment link <address> --pairing-code <code> --access <mode>`). Use **Link several…** or `--from <file>` for batch linking.
3. Links are one-way (tick **Also link … back** for two-way) and do not chain. Links expire after 30 days of inactivity and can be revoked in **Settings → Sharing & access** or **Forget**.

- **Access boundary**: Agents never get more permissions on the target than the link's access level or their own thread mode. Below Full access, linked agents can only modify threads they started and skip project setup scripts.
- **Delegation**: Agents can target a linked machine with `delegate_task`, or ask you to link an unlinked machine via an in-thread approval card.

### Read a linked machine's threads

Open a delegated task or thread link on a linked machine to follow it live (read-only) in the right panel without pairing your client directly. Click **Connect to interact** to pair and take action (one-click if the link has Full access and you can manage access). Files, images, and HTML renders stay on the remote machine until you connect directly.

### Continue a thread on another machine

A thread can move to a linked machine with its conversation and its code: commits you have not pushed, uncommitted edits and new files. Choose **Continue on another machine** from the thread's menu or the command palette (the thread's long-press menu on mobile), then pick the machine. The thread has to be idle.

You can also tell the agent to move it, for example "I need to wrap up, move this to my VPS". The agent can only ask: a card in the thread lets you pick the machine and confirm, or decline. Once you accept, the agent finishes its reply, then the thread moves and picks up where it said it would. Sending a message before then cancels the move.

If you choose a machine this app is connected to and it still needs a link, you can set up that link from the move card. If the project is missing, choose **Add project and move** to clone it on the destination as part of the move.

The thread continues there in a new worktree of the project with the same repository, and the copy here becomes read-only with a way to open it there. Ignored files such as `.env` stay behind, and a move larger than 50 MB asks you to push the branch first. A long conversation arrives with its most recent messages. Thread moves require a repository without Git submodules.

If the other machine's branch has commits this one lacks, the move is refused and nothing changes on either side. Repositories with Git LFS files stay on the source machine.

Over a link with less than full access, the thread arrives limited the way that link's delegated work is: it runs at most in the link's mode, and its agent cannot change your other threads there or use that machine's links. Moving it from an app that is also connected to the other machine lifts this. Otherwise open the thread there and choose **Make it a normal thread**.

## Manage or revoke access

Manage pairing links and active client sessions in **Settings → Sharing & access** or via `npie auth --help`.

- **Scoped tokens**: Pass `--scope <scope>` (repeatable) to `npie pair`, `npie auth pairing create`, or `npie auth session issue` to restrict permissions (e.g. `orchestration:read`, `source-control:write`, `filesystem:read`, `filesystem:write`, `terminal:operate`, `relay:configure`). Re-pair with a fresh link to change an existing client's scopes.
- **Deregister from Npie Connect**: Open your account menu → **Npie Connect → Deregister** (or `npie connect unlink` / `npie connect logout` on CLI hosts). Idle tunnels are automatically cleaned up after 5–10 minutes offline and recreated on reconnect (hosts on older versions offline for 7+ days need an update first).
- Treat pairing URLs and codes as passwords—never paste them into logs or screenshots.

## Desktop app as a remote only

Switch off **Settings → Environments → Local environment** in the desktop app to run with no local server, WSL backend, or incoming connections while continuing to drive remote hosts (if a local background service uses the same Npie home, **Open in** still works locally).

## Troubleshooting

See [Npie Connect troubleshooting](./t3-connect-troubleshooting.md) for step-by-step connection diagnostics, and [Outside agents](./outside-agents.md) for MCP connections.
