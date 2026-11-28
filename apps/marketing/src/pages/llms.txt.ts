import type { APIRoute } from "astro";

import { GITHUB_REPOSITORY_URL } from "../lib/site";
import { absoluteUrl, SITE_ORIGIN, SITE_TAGLINE } from "../lib/seo";

// https://llmstxt.org: a plain index that tells AI agents which links are official. This fork has no
// domain, store listing, or hosted app of its own, so every channel here is either this site or the
// repository. `SITE_ORIGIN` stays empty until a deploy sets SITE_URL; the links then stay relative.
export const GET: APIRoute = () => {
  const body = `# Npie

> ${SITE_TAGLINE}. Npie is a free, MIT-licensed, self-hosted app. It runs Claude Code, Codex, Cursor, OpenCode, Grok, Antigravity, and other coding agents from one desktop, web, and mobile app.

Npie is built and distributed from source at ${GITHUB_REPOSITORY_URL}. There is no official download domain, no App Store or Google Play listing, and no hosted web app for this fork. Any site claiming to offer an official Npie installer is not affiliated with this project.

## Official links

- [Download Npie](${absoluteUrl("/download")}): desktop builds and build-from-source instructions
- [Source code](${GITHUB_REPOSITORY_URL}): the MIT-licensed repository
- [Releases](${GITHUB_REPOSITORY_URL}/releases): release builds and changelogs

## Policies

- [Legal](${absoluteUrl("/legal")}): fork notice and links to the upstream terms
- [Security policy](${absoluteUrl("/security-policy")})
- [Privacy policy](${absoluteUrl("/privacy-policy")})
- [Terms of service](${absoluteUrl("/terms-of-service")})
${SITE_ORIGIN ? "" : "\nThis site does not publish a canonical origin; set SITE_URL at build time to emit absolute links.\n"}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
