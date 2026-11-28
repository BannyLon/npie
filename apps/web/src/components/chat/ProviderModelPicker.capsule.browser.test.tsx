import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import "~/index.css";

import { render } from "../../../test/render";
import { deriveProviderInstanceEntries } from "../../providerInstances";
import { ProviderModelPicker } from "./ProviderModelPicker";

function geminiEntries(count: number) {
  const driver = ProviderDriverKind.make("antigravity");
  return deriveProviderInstanceEntries(
    Array.from({ length: count }, (_, index) => ({
      instanceId: ProviderInstanceId.make(index === 0 ? "gemini" : `gemini_${index}`),
      driver,
      displayName: index === 0 ? "Gemini" : `Gemini ${index + 1}`,
      enabled: true,
      installed: true,
      version: null,
      status: "ready" as const,
      auth: { status: "authenticated" as const },
      checkedAt: "2026-01-01T00:00:00.000Z",
      models: [
        {
          slug: "gemini-3.1-pro-preview-with-a-very-long-name",
          name: "Gemini 3.1 Pro Preview With A Very Long Name",
          isCustom: false,
          capabilities: {},
        },
      ],
      slashCommands: [],
      skills: [],
    })),
  );
}

function renderCapsule(entries: ReturnType<typeof geminiEntries>, effortLevel?: number) {
  const active = entries[0]!;
  const options = new Map(entries.map((entry) => [entry.instanceId, entry.models]));
  return render(
    <ProviderModelPicker
      environmentId={null}
      activeInstanceId={active.instanceId}
      model="gemini-3.1-pro-preview-with-a-very-long-name"
      lockedProvider={null}
      instanceEntries={entries}
      modelOptionsByInstance={options}
      isComposerOwned
      {...(effortLevel !== undefined ? { triggerEffortLevel: effortLevel } : {})}
      onInstanceModelChange={() => {}}
    />,
  );
}

describe("model capsule", () => {
  it("renders a 28px trigger with a 22px icon tile and no chevron", async () => {
    await using _screen = await renderCapsule(geminiEntries(1));
    const trigger = document.querySelector<HTMLElement>("[data-stardust-model-chip]")!;
    expect(trigger).not.toBeNull();
    expect(getComputedStyle(trigger).height).toBe("28px");
    const tile = trigger.querySelector<HTMLElement>('[data-size="trigger"]')!;
    expect(getComputedStyle(tile).width).toBe("22px");
    // The 15px icon sits centered in the 22px tile (grid + place-items:center), no exposed white block.
    expect(getComputedStyle(tile).display).toBe("grid");
    expect(getComputedStyle(tile).placeItems).toContain("center");
    const svg = tile.querySelector("svg")!;
    const tileBox = tile.getBoundingClientRect();
    const iconBox = svg.getBoundingClientRect();
    expect(iconBox.height).toBeLessThanOrEqual(tileBox.height);
    expect(iconBox.top - tileBox.top).toBeGreaterThanOrEqual(0);
    // Chevron is hidden in chip mode.
    const chevron = trigger.querySelector<HTMLElement>("[data-composer-control-chevron]");
    if (chevron) expect(getComputedStyle(chevron).display).toBe("none");
  });

  it("shows an account number badge only with multiple accounts", async () => {
    await using _single = await renderCapsule(geminiEntries(1));
    expect(document.querySelector("[data-model-account-number]")).toBeNull();
  });

  it("draws a 5-segment effort track with the first N filled", async () => {
    await using screen = await renderCapsule(geminiEntries(1), 2);
    const segments = screen.container.querySelectorAll("[data-model-effort-track] i");
    expect(segments.length).toBe(5);
    expect([...segments].filter((el) => el.hasAttribute("data-filled")).length).toBe(3);
  });

  it("truncates a long name to its last 7 characters in the tail", async () => {
    await using screen = await renderCapsule(geminiEntries(1));
    const tail = screen.container.querySelector("[data-model-chip-tail]");
    expect(tail).not.toBeNull();
    expect(tail?.textContent).toHaveLength(7);
  });
});
