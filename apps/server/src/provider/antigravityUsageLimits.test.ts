import * as Effect from "effect/Effect";
import { describe, expect, it } from "@effect/vitest";

import {
  parseAntigravityCliUsageOutput,
  decodeGoKeyringSecret,
  antigravityModelWindows,
} from "./antigravityUsageLimits.ts";

describe("Antigravity subscription limits", () => {
  it("keeps every model's quota separate instead of merging them into one family window", () => {
    const windows = antigravityModelWindows({
      models: {
        "gemini-3-flash": {
          modelProvider: "MODEL_PROVIDER_GOOGLE",
          quotaInfo: { remainingFraction: 0.62, resetTime: "2026-11-22T18:00:00.000Z" },
          weeklyQuotaInfo: { remainingFraction: 0.8 },
        },
        "gemini-3-pro": {
          modelProvider: "MODEL_PROVIDER_GOOGLE",
          quotaInfo: { remainingFraction: 0.05 },
        },
        "claude-sonnet-4-5": {
          modelProvider: "MODEL_PROVIDER_ANTHROPIC",
          quotaInfo: { remainingFraction: 0.9 },
        },
      },
    });
    const perModel = windows.filter((window) => window.modelIds !== undefined);
    expect(perModel).toHaveLength(4);
    expect(perModel.filter((window) => window.id.startsWith("gemini-model-"))).toHaveLength(3);

    const flashQuota = perModel.find(
      (window) => window.id === "gemini-model-gemini-3-flash-quota",
    )!;
    expect(flashQuota.usedPercent).toBe(38);
    expect(flashQuota.modelIds).toEqual(["gemini-3-flash", "gemini-3-flash"]);
    expect(flashQuota.resetsAt).toBe("2026-11-22T18:00:00.000Z");
    expect(flashQuota.kind).toBe("other");

    const flashWeekly = perModel.find(
      (window) => window.id === "gemini-model-gemini-3-flash-weekly",
    )!;
    expect(flashWeekly.usedPercent).toBeCloseTo(20);
    expect(flashWeekly.kind).toBe("weekly");
    expect(flashWeekly.windowDurationMins).toBe(7 * 24 * 60);
  });

  it("normalises model ids while keeping the legacy pool prefix", () => {
    const windows = antigravityModelWindows({
      models: {
        "models/gpt-5-mini": {
          modelProvider: "MODEL_PROVIDER_OPENAI",
          quotaInfo: { remainingFraction: 0.5 },
        },
      },
    });
    const window = windows.find((candidate) => candidate.modelIds !== undefined)!;
    expect(window.id).toBe("gpt-model-gpt-5-mini-quota");
    expect(window.modelIds).toEqual(["models/gpt-5-mini", "gpt-5-mini"]);
  });

  it("decodes go-keyring's macOS encodings", () => {
    const value = "a-secret-token";
    const bytes = (s: string) => Array.from(new TextEncoder().encode(s));
    expect(decodeGoKeyringSecret(bytes(value))).toBe(value);
    expect(
      decodeGoKeyringSecret(bytes(`go-keyring-base64:${Buffer.from(value).toString("base64")}`)),
    ).toBe(value);
    expect(
      decodeGoKeyringSecret(bytes(`go-keyring-encoded:${Buffer.from(value).toString("hex")}`)),
    ).toBe(value);
  });

  it.effect("parses quota windows from the official agy usage JSON", () =>
    Effect.gen(function* () {
      const stdout = JSON.stringify({
        status: "SUCCESS",
        command: {
          name: "usage",
          data: {
            groups: [
              {
                name: "Gemini Models",
                buckets: [
                  {
                    id: "gemini-weekly",
                    name: "Weekly Limit Remaining",
                    window: "weekly",
                    remaining_fraction: 0.25,
                    reset_time: "2026-12-03T08:40:05Z",
                  },
                  {
                    id: "gemini-5h",
                    name: "Five Hour Limit Remaining",
                    window: "5h",
                    remaining_fraction: 0.9,
                    disabled: true,
                  },
                ],
              },
              {
                name: "Claude and GPT models",
                buckets: [
                  {
                    id: "3p-weekly",
                    window: "weekly",
                    remaining_fraction: 0.4,
                  },
                ],
              },
            ],
          },
        },
      });
      const windows = yield* parseAntigravityCliUsageOutput(
        stdout,
        Date.parse("2026-11-27T00:00:00Z"),
      );
      expect(windows.map((w) => w.id)).toEqual(["gemini-weekly", "3p-weekly"]);
      const gemini = windows.find((w) => w.id === "gemini-weekly")!;
      expect(gemini.usedPercent).toBeCloseTo(75);
      expect(gemini.kind).toBe("weekly");
      expect(gemini.label).toContain("Gemini");
      expect(windows.find((w) => w.id === "3p-weekly")?.label).toContain("Claude & GPT");
    }),
  );
});
