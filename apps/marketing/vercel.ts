import type { VercelConfig } from "@vercel/config/v1";

// Npie is self-hosted. This config only describes how to build the static site if someone chooses
// to deploy it; it deliberately contains no Npie-operated domain, app host, or store redirects.
// Set SITE_URL in the deploy environment so canonical and sitemap URLs become absolute.
export const config: VercelConfig = {
  // Deployments are triggered manually; nothing here points at an Npie-operated Vercel project.
  git: {
    deploymentEnabled: false,
  },
  installCommand: "npm install -g vite-plus && vp install --filter '@t3tools/marketing...'",
  buildCommand: "vp run --filter @t3tools/marketing build",
  outputDirectory: "dist",
  // One URL per page: `/download/` and `/download` both served 200 before, which splits ranking signals.
  trailingSlash: false,
  redirects: [
    // There is no hosted web app and no mobile app listing in this fork; send both to the
    // download page, which explains how to build from source.
    {
      source: "/app",
      destination: "/download",
      permanent: true,
    },
    {
      source: "/mobile",
      destination: "/download",
      permanent: false,
    },
  ],
};
