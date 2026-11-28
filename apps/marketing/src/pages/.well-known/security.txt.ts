import type { APIRoute } from "astro";

import { absoluteUrl, SITE_ORIGIN } from "../../lib/seo";

// RFC 9116 requires an Expires date. Deriving it from the build keeps the file valid as long as
// the site deploys at least once a year.
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// This fork has no security mailbox or domain of its own. Reports go through the repository's
// private vulnerability reporting instead of a fictional `security@` address.
const REPOSITORY_SECURITY_URL = "https://github.com/BannyLon/npie/security/advisories/new";

export const GET: APIRoute = () => {
  const body = [
    `Contact: ${REPOSITORY_SECURITY_URL}`,
    `Policy: ${absoluteUrl("/security-policy")}`,
    // RFC 9116 wants an absolute Canonical URI; without a configured origin there is no absolute
    // URL we could honestly claim, so the field is omitted until SITE_URL is set.
    ...(SITE_ORIGIN ? [`Canonical: ${absoluteUrl("/.well-known/security.txt")}`] : []),
    "Preferred-Languages: en, zh",
    `Expires: ${new Date(Date.now() + ONE_YEAR_MS).toISOString()}`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
