import type {
  EnvironmentId,
  ProviderInstanceId,
  ServerProvider,
  ServerProviderUsageWindow,
  UsageLimitSourceSnapshots,
} from "@t3tools/contracts";
import { collectProviderUsageLimits } from "@t3tools/shared/usageLimits";
import { useMemo } from "react";

import { useServerConfigs } from "../../state/entities";
import { useEnvironmentProviders } from "../../state/environments";

/** A model's own remaining quota, never a family-wide guess. */
export interface ModelPickerQuota {
  readonly usedPercent: number;
  readonly remainingPercent: number;
  readonly resetsAt?: string;
  readonly windowLabel: string;
  readonly kind: ServerProviderUsageWindow["kind"];
}

export type ModelPickerQuotas = ReadonlyMap<
  ProviderInstanceId,
  ReadonlyMap<string, ModelPickerQuota>
>;

const EMPTY_PROVIDERS: ReadonlyArray<ServerProvider> = [];
const EMPTY_SOURCES: UsageLimitSourceSnapshots = [];

export function normaliseModelId(value: string): string {
  return value.replace(/^models\//, "").toLowerCase();
}

function toQuota(window: ServerProviderUsageWindow): ModelPickerQuota {
  const used = Math.max(0, Math.min(100, window.usedPercent));
  return {
    usedPercent: used,
    remainingPercent: 100 - used,
    ...(window.resetsAt ? { resetsAt: window.resetsAt } : {}),
    windowLabel: window.label,
    kind: window.kind,
  };
}

/**
 * Builds a per-instance index from the same usage data the Limits panel uses. Only windows that
 * explicitly name a model are indexed: a family pool would overstate or understate a single row.
 */
export function useModelPickerQuotas(input: {
  readonly environmentId: EnvironmentId | null;
  readonly instanceIds: ReadonlyArray<ProviderInstanceId>;
}): ModelPickerQuotas {
  const providersByEnvironment = useEnvironmentProviders();
  const serverConfigs = useServerConfigs();
  const providers =
    input.environmentId === null
      ? EMPTY_PROVIDERS
      : (providersByEnvironment.get(input.environmentId) ?? EMPTY_PROVIDERS);
  const sources =
    input.environmentId === null
      ? EMPTY_SOURCES
      : (serverConfigs.get(input.environmentId)?.usageLimitSources ?? EMPTY_SOURCES);
  const instanceKey = input.instanceIds.join("\u0000");

  return useMemo(() => {
    const result = new Map<ProviderInstanceId, Map<string, ModelPickerQuota>>();
    const now = Date.now();
    for (const instanceId of instanceKey.split("\u0000")) {
      if (!instanceId) continue;
      const typedId = instanceId as ProviderInstanceId;
      const report = collectProviderUsageLimits(
        typedId,
        providers as ServerProvider[],
        sources,
        now,
      );
      if (!report) continue;
      const byModel = result.get(typedId) ?? new Map<string, ModelPickerQuota>();
      result.set(typedId, byModel);
      for (const account of report.accounts) {
        for (const window of account.limits.windows) {
          if (window.modelIds === undefined) continue;
          const quota = toQuota(window);
          for (const id of window.modelIds) {
            const key = normaliseModelId(id);
            const previous = byModel.get(key);
            // The strictest applicable window wins: a nearly spent short window matters most.
            if (!previous || quota.usedPercent > previous.usedPercent) byModel.set(key, quota);
          }
        }
      }
    }
    return result;
  }, [providers, sources, instanceKey]);
}

export function resolveModelQuota(
  quotas: ModelPickerQuotas | undefined,
  instanceId: ProviderInstanceId,
  slug: string,
): ModelPickerQuota | undefined {
  if (!quotas) return undefined;
  const byModel = quotas.get(instanceId);
  if (!byModel) return undefined;
  const key = normaliseModelId(slug);
  // Sub-provider rows can carry only a short name, so compare every related catalog id.
  // The strictest window wins even when an exact key exists (e.g. a spent weekly window).
  let best: ModelPickerQuota | undefined;
  for (const [modelId, quota] of byModel) {
    if (modelId !== key && !modelId.includes(key) && !key.includes(modelId)) continue;
    if (!best || quota.usedPercent > best.usedPercent) best = quota;
  }
  return best;
}
