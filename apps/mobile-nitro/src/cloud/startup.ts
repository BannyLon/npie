import { CONNECT_ENABLED } from "./config.ts";

export type CloudStartDecision = "start" | "fallback" | "none";

type CatalogEntry = {
  readonly enabled: boolean;
  readonly target: { readonly _tag: string };
};

/**
 * Decides when startup should ask Clerk for an account. The fork ships Connect off, so the
 * default is always `none` and no account, relay or timer is touched.
 */
export function cloudStartDecision(entries: ReadonlyArray<CatalogEntry>): CloudStartDecision {
  if (!CONNECT_ENABLED || entries.length === 0) return "none";
  const enabled = entries.filter((entry) => entry.enabled);
  const hasEnabledRelay = enabled.some((entry) => entry.target._tag === "RelayConnectionTarget");
  const hasEnabledDirect = enabled.some((entry) => entry.target._tag !== "RelayConnectionTarget");
  if (hasEnabledRelay || !hasEnabledDirect) return "start";
  return "fallback";
}
