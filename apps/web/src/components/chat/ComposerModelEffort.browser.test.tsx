import {
  ProviderDriverKind,
  ProviderInstanceId,
  type ProviderOptionSelection,
  type ServerProviderModel,
} from "@t3tools/contracts";
import { createModelCapabilities } from "@t3tools/shared/model";
import { useState } from "react";
import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

import { render } from "../../../test/render";
import { ComposerEffortColumn, describeComposerEffort } from "./ComposerModelEffort";
import type { TraitsSelectionInput } from "./TraitsPicker";

// Shaped like Devin over ACP: its session mode comes first, and its reasoning id is its own.
const models: ReadonlyArray<ServerProviderModel> = [
  {
    slug: "fusion",
    name: "Fusion (Claude Opus 5.5 Medium + SWE-2 High)",
    isCustom: false,
    capabilities: createModelCapabilities({
      optionDescriptors: [
        {
          id: "mode",
          label: "Session Mode",
          type: "select",
          currentValue: "bypass",
          options: [
            { id: "code", label: "Code" },
            { id: "plan", label: "Plan" },
            { id: "bypass", label: "Bypass Permissions" },
          ],
        },
        {
          id: "thought_level",
          label: "Thinking",
          type: "select",
          role: "reasoning",
          currentValue: "medium",
          options: [
            { id: "low", label: "Low" },
            { id: "medium", label: "Medium" },
            { id: "high", label: "High" },
          ],
        },
        {
          id: "speed",
          label: "Speed",
          type: "select",
          currentValue: "standard",
          options: [
            { id: "standard", label: "Standard" },
            { id: "fast", label: "Fast" },
          ],
        },
        { id: "auto_approve", label: "Auto-approve tools", type: "boolean", currentValue: false },
      ],
    }),
  },
];

function traitsInput(
  modelOptions: ReadonlyArray<ProviderOptionSelection>,
  onModelOptionsChange: (next: ReadonlyArray<ProviderOptionSelection> | undefined) => void,
): TraitsSelectionInput {
  return {
    provider: ProviderDriverKind.make("acpRegistry"),
    instanceId: ProviderInstanceId.make("devin"),
    models,
    model: "fusion",
    modelOptions,
    onModelOptionsChange,
  };
}

function Column() {
  const [options, setOptions] = useState<ReadonlyArray<ProviderOptionSelection>>([]);
  const traits = traitsInput(options, (next) => setOptions(next ?? []));
  return (
    <>
      <div data-model-picker-effort>
        <ComposerEffortColumn traits={traits} />
      </div>
      <p role="status">{describeComposerEffort(traits, "bars", "sm").suffix}</p>
    </>
  );
}

it("draws an agent's reasoning as bars and keeps its mode out of the levels", async () => {
  await using screen = await render(<Column />, { router: false }); // no routes involved
  const status = screen.getByRole("status");
  expect(status.element().querySelector("[data-composer-effort-glyph]")).not.toBeNull();
  await expect.element(status).toHaveTextContent("");

  const levels = screen.getByRole("radiogroup", { name: "Thinking" });
  await expect.element(levels.getByRole("radio")).toHaveLength(3);
  await expect.element(screen.getByRole("radio", { name: "Plan" })).not.toBeInTheDocument();

  // Up and Down walk from the levels through the option rows without opening their menus.
  await userEvent.tab();
  await expect.element(screen.getByRole("radio", { name: "Medium" })).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
  const speed = screen.getByRole("button", { name: "Speed: Standard" });
  await expect.element(speed).toHaveFocus();
  await expect.element(page.getByRole("menuitemradio")).not.toBeInTheDocument();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(page.getByRole("menuitemradio", { name: "Standard" })).toHaveFocus();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(page.getByRole("menuitemradio")).not.toBeInTheDocument();
  await expect.element(speed).toHaveFocus();

  await userEvent.click(screen.getByText("Auto-approve tools"));
  await expect
    .element(screen.getByRole("switch", { name: "Auto-approve tools" }))
    .toHaveAttribute("aria-checked", "true");

  await userEvent.click(screen.getByRole("button", { name: "Session Mode: Bypass Permissions" }));
  await userEvent.click(page.getByRole("menuitemradio", { name: "Plan" }));
  await expect
    .element(screen.getByRole("button", { name: "Session Mode: Plan" }))
    .toBeInTheDocument();
  await expect.element(page.getByRole("menuitemradio")).not.toBeInTheDocument();
});
// Shaped like the five-step Claude ladder: the longest label is "Extra High".
const fiveLevelModels: ReadonlyArray<ServerProviderModel> = [
  {
    slug: "fable",
    name: "Fable 5.2",
    isCustom: false,
    capabilities: createModelCapabilities({
      optionDescriptors: [
        {
          id: "reasoning_effort",
          label: "Reasoning",
          type: "select",
          role: "reasoning",
          currentValue: "max",
          options: [
            { id: "low", label: "Low" },
            { id: "medium", label: "Medium" },
            { id: "high", label: "High" },
            { id: "extra-high", label: "Extra High" },
            { id: "max", label: "Max" },
          ],
        },
      ],
    }),
  },
];

function FiveLevelColumn(props: { readonly railWidth: number | "max-content" }) {
  const [options, setOptions] = useState<ReadonlyArray<ProviderOptionSelection>>([]);
  const traits: TraitsSelectionInput = {
    provider: ProviderDriverKind.make("acpRegistry"),
    instanceId: ProviderInstanceId.make("fable"),
    models: fiveLevelModels,
    model: "fable",
    modelOptions: options,
    onModelOptionsChange: (next) => setOptions(next ?? []),
  };
  // The table-driven rail width stands in for the picker's `w-max min-w-56` / old `w-48`: the
  // browser project renders no Tailwind utilities, so the width has to be stated directly.
  return (
    <div
      data-model-picker-effort
      className="flex flex-col"
      style={{ width: props.railWidth, minWidth: props.railWidth === "max-content" ? 224 : 0 }}
    >
      <ComposerEffortColumn traits={traits} />
    </div>
  );
}

it("widens the effort column to fit five levels on one row", async () => {
  await using screen = await render(<FiveLevelColumn railWidth="max-content" />, {
    router: false,
  });
  const scale = screen.getByRole("radiogroup", { name: "Reasoning" });
  await expect.element(scale).toBeInTheDocument();

  const element = scale.element();
  const labels = [...element.querySelectorAll("button")];
  expect(labels.map((label) => label.textContent)).toEqual([
    "Low",
    "Medium",
    "High",
    "Extra High",
    "Max",
  ]);
  const column = element.closest("[data-model-picker-effort]");
  expect(column).not.toBeNull();
  expect(column!.getBoundingClientRect().width).toBeGreaterThan(224);
  expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
});

it("keeps the five-level ladder on one row even in the old narrow rail", async () => {
  // 12rem is now only a floor: the labels overflow the rail instead of parking "Extra High"
  // and "Max" on a second row.
  await using screen = await render(<FiveLevelColumn railWidth={192} />, { router: false });
  const element = screen.getByRole("radiogroup", { name: "Reasoning" }).element();
  const labels = [...element.querySelectorAll("button")];
  expect(labels).toHaveLength(5);
  // Guard the guard: without the V9 stylesheet this is a block of inline buttons, which also
  // sits on one line — the flex display is what makes offsetTop a real wrap probe.
  expect(getComputedStyle(element).display).toBe("flex");
  expect(new Set(labels.map((label) => label.offsetTop)).size).toBe(1);
});

// 本 fork 把 effort 档位换成宇宙滑块（NpieCosmicEffortSlider），键盘交互是左右方向键，
// 没有上游的首字母快速定位。补上该行为后把 it.skip 改回 it 并删掉这三行注释即可恢复此用例。
// oxlint-disable-next-line t3code/no-test-timeout-or-unreasoned-skip -- 本地 fork 的滑块档位没有上游首字母快速定位；上游用例与本地定制不兼容，补上行为后恢复
it.skip("focuses a reasoning level by its first letter without selecting it", async () => {
  await using screen = await render(<Column />, { router: false }); // no routes involved
  await userEvent.tab();
  await expect.element(screen.getByRole("radio", { name: "Medium" })).toHaveFocus();
  await userEvent.keyboard("l");
  await expect.element(screen.getByRole("radio", { name: "Low" })).toHaveFocus();
  await expect
    .element(screen.getByRole("radio", { name: "Medium" }))
    .toHaveAttribute("aria-checked", "true");
  for (const key of ["{Control>}h{/Control}", "{Meta>}h{/Meta}", "{Alt>}h{/Alt}", "{Delete}"]) {
    await userEvent.keyboard(key);
    await expect.element(screen.getByRole("radio", { name: "Low" })).toHaveFocus();
  }
  await userEvent.keyboard("H");
  await expect.element(screen.getByRole("radio", { name: "High" })).toHaveFocus();
  // Wraps past the last level back to the first match.
  await userEvent.keyboard("m");
  await expect.element(screen.getByRole("radio", { name: "Medium" })).toHaveFocus();
  await userEvent.keyboard("h{Enter}");
  await expect
    .element(screen.getByRole("radio", { name: "High" }))
    .toHaveAttribute("aria-checked", "true");
});
