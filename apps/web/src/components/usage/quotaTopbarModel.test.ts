import { describe, expect, it } from "vite-plus/test";
import { ProviderDriverKind } from "@t3tools/contracts";

import { visibleQuotaWindows, type QuotaAccount } from "./quotaTopbarModel";

function account(driver: string, windowIds: string[]): QuotaAccount {
  return {
    id: "a",
    driver: ProviderDriverKind.make(driver),
    label: "A",
    alias: "Subscription",
    limits: {
      checkedAt: "2026-11-27T12:00:00Z",
      windows: windowIds.map((id) => ({
        id,
        label: id,
        kind: "other" as const,
        usedPercent: 10,
      })),
    },
    connected: true,
    failed: false,
    title: "A",
    name: "",
    instances: [],
  };
}

describe("visibleQuotaWindows", () => {
  it("keeps only Gemini buckets for Antigravity", () => {
    const windows = visibleQuotaWindows(
      account("antigravity", [
        "gemini-weekly",
        "gemini-5h",
        "3p-weekly",
        "claude-model-claude-opus-4-6-thinking-quota",
        "gpt-model-gpt-oss-120b-medium-quota",
      ]),
    );
    expect(windows.map((w) => w.id)).toEqual(["gemini-weekly", "gemini-5h"]);
  });

  it("keeps all windows for other providers", () => {
    const ids = ["weekly", "5h", "session"];
    expect(visibleQuotaWindows(account("codex", ids)).map((w) => w.id)).toEqual(ids);
  });
});
