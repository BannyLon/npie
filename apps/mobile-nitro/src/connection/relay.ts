import { DpopProof, ManagedRelay } from "@t3tools/client-runtime/relay";
import { RelayMobileClientId } from "@t3tools/contracts/relay";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { CONNECT_ENABLED, RELAY_URL } from "../cloud/config.ts";
import { makeLoadOrCreateProofKey } from "../cloud/dpop.ts";
import { t3Platform } from "../platform/native.ts";

// The Keychain-backed key reports as "expo-secure-store", the only native store the contract names.
const layerDpopSigner = DpopProof.layerSigner({
  keyStore: "expo-secure-store",
  loadOrCreateKey: Effect.suspend(() => makeLoadOrCreateProofKey(t3Platform())),
});

// Default-off: the web Connect switch gates the relay URL; an empty URL makes ManagedRelay
// return its disabled client, so no HTTP client or hosted relay connection is created.
export const layer = ManagedRelay.layer({
  relayUrl: CONNECT_ENABLED && RELAY_URL ? RELAY_URL : "",
  clientId: RelayMobileClientId,
}).pipe(Layer.provideMerge(layerDpopSigner));
