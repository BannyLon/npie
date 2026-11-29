import type { ScopedThreadRef } from "@t3tools/contracts";
import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { ThreadFindStart } from "./threadFind";

// Spotlight rows are picked in one view (the palette) but the match lives in
// another (the thread), which mounts after the route changes. The request is
// held here for that mount rather than lost with the palette.
const EVENT = "t3:spotlight-match";
const REQUEST_TTL_MS = 30_000;

export interface SpotlightMatchRequest {
  readonly thread: ScopedThreadRef;
  readonly query: string;
  /** The message the result came from, so find starts there instead of at the top. */
  readonly start?: ThreadFindStart;
}

let pending: (SpotlightMatchRequest & { readonly createdAt: number }) | null = null;

export function requestSpotlightMatch(target: SpotlightMatchRequest): void {
  pending = { ...target, createdAt: Date.now() };
  window.dispatchEvent(new Event(EVENT));
}

/** Hands the request to the thread it belongs to, once; other threads ignore it. */
export function consumeSpotlightMatch(thread: ScopedThreadRef): SpotlightMatchRequest | null {
  if (!pending) return null;
  if (Date.now() - pending.createdAt > REQUEST_TTL_MS) {
    pending = null;
    return null;
  }
  if (scopedThreadKey(pending.thread) !== scopedThreadKey(thread)) return null;
  const { createdAt: _createdAt, ...request } = pending;
  pending = null;
  return request;
}

export function subscribeSpotlightMatch(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
