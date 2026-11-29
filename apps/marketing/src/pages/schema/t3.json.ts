import type { APIRoute } from "astro";

import { buildT3ProjectFileJsonSchema } from "@t3tools/shared/t3ProjectFile";

import { SITE_ORIGIN } from "../../lib/seo";

// The shared schema is authored upstream and still advertises the project's original domain in its
// `$id` and in two description strings. This fork does not own that domain, so the served document
// rewrites it: links point at this deployment when SITE_URL is set, and stay site-relative otherwise.
const schemaUrl = () => (SITE_ORIGIN ? `${SITE_ORIGIN}/schema/t3.json` : "/schema/t3.json");

const legacyOriginOf = (schema: Record<string, unknown>): string | null => {
  const id = schema.$id;
  if (typeof id !== "string") return null;
  try {
    return new URL(id).origin;
  } catch {
    return null;
  }
};

const rewrite = (value: unknown, legacyOrigin: string | null): unknown => {
  if (typeof value === "string") {
    const withoutSchemaUrl = value.replace(
      legacyOrigin ? `${legacyOrigin}/schema/t3.json` : "",
      schemaUrl(),
    );
    return legacyOrigin ? withoutSchemaUrl.replaceAll(legacyOrigin, "the repository") : value;
  }
  if (Array.isArray(value)) return value.map((entry) => rewrite(entry, legacyOrigin));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        rewrite(entry, legacyOrigin),
      ]),
    );
  }
  return value;
};

// Machine-readable description of the `t3.json` project file. The filename and the file format keep
// their `t3` name: that is the on-disk contract Npie reads, not a brand string.
export const GET: APIRoute = () => {
  const source = buildT3ProjectFileJsonSchema();
  const schema = rewrite(source, legacyOriginOf(source)) as Record<string, unknown>;
  schema.$id = schemaUrl();
  return new Response(`${JSON.stringify(schema, null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });
};
