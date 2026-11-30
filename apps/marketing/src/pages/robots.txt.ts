import type { APIRoute } from "astro";

import { SITE_ORIGIN } from "../lib/seo";

// The sitemap line needs an absolute URL, so it is only emitted when a deploy sets SITE_URL.
// Without an origin the file still allows crawling; it just does not advertise a sitemap host
// this fork does not own.
export const GET: APIRoute = () => {
  const body = [
    "User-agent: *",
    "Allow: /",
    ...(SITE_ORIGIN ? [`Sitemap: ${SITE_ORIGIN}/sitemap.xml`] : []),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
