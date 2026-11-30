import type { ProviderInstanceId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  type ModelPickerQuota,
  type ModelPickerQuotas,
  normaliseModelId,
  resolveModelQuota,
} from "./useModelPickerQuotas";

const instanceId = "antigravity:main" as ProviderInstanceId;
const quota = (usedPercent: number): ModelPickerQuota => ({
  usedPercent,
  remainingPercent: 100 - usedPercent,
  windowLabel: "Gemini 3 Flash · Quota",
  kind: "other",
});

const quotas: ModelPickerQuotas = new Map([
  [
    instanceId,
    new Map([
      ["gemini-3-flash", quota(62)],
      ["gpt-5-mini", quota(12)],
    ]),
  ],
]);

describe("useModelPickerQuotas matching", () => {
  it("normalises catalog ids before indexing", () => {
    expect(normaliseModelId("models/Gemini-3-Flash")).toBe("gemini-3-flash");
  });

  it("finds a model by its exact slug", () => {
    expect(resolveModelQuota(quotas, instanceId, "gemini-3-flash")?.remainingPercent).toBe(38);
  });

  it("finds a short sub-provider row by its catalog id", () => {
    expect(resolveModelQuota(quotas, instanceId, "flash")?.usedPercent).toBe(62);
  });

  it("returns the strictest window when several ids match", () => {
    const withWeekly: ModelPickerQuotas = new Map([
      [
        instanceId,
        new Map([
          ["gemini-3-flash", quota(62)],
          ["gemini-3-flash-weekly", quota(92)],
        ]),
      ],
    ]);
    expect(resolveModelQuota(withWeekly, instanceId, "gemini-3-flash")?.usedPercent).toBe(92);
  });

  it("leaves a row bare when the provider reports no per-model window", () => {
    expect(resolveModelQuota(quotas, instanceId, "claude-sonnet-4-5")).toBeUndefined();
    expect(
      resolveModelQuota(quotas, "other-instance" as ProviderInstanceId, "gpt-5-mini"),
    ).toBeUndefined();
    expect(resolveModelQuota(undefined, instanceId, "gpt-5-mini")).toBeUndefined();
  });
});
