# Security policy

## Reporting a vulnerability

Open a private report through GitHub's [private vulnerability reporting](https://github.com/BannyLon/npie/security/advisories/new)
for this repository. Please do not disclose an issue publicly until we have had a reasonable
opportunity to investigate and fix it.

This is a self-hosted project maintained by volunteers. Reports are read on a best-effort basis;
there is no bug bounty and no guaranteed response time.

## Scope

This policy covers the code in this repository: the Npie server, the desktop, web, and mobile
clients, and the shared packages.

It does **not** cover the coding agents Npie drives (Claude Code, Codex, Cursor, and the rest).
Those are separate products — report problems in them to their own vendors.

Upstream T3 Code has its own policy at
[pingdotgg/t3code](https://github.com/pingdotgg/t3code/security). If a finding also affects
upstream, report it there as well.

## What helps a report

- The version or commit you tested (`t3 --version`, or `git rev-parse HEAD`)
- Your platform and how you connected (local, LAN, Tailscale, SSH)
- The steps that reproduce it, and what you expected instead
- Whether the issue needs a malicious peer on the network, or only local access

## Related

- [Full security notes](../SECURITY.md) — the threat model and trust boundaries this project
  inherits from upstream
- [Remote access](../docs/user/remote-access.md) — how connections are authenticated
