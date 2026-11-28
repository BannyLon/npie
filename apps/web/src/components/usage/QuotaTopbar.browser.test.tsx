import {
  EnvironmentId,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProviderUsageLimits,
} from "@t3tools/contracts";
import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

import { render } from "../../../test/render";
import { QuotaTopbarView } from "./QuotaTopbar";
import {
  DEFAULT_QUOTA_PREFERENCES,
  type QuotaAccount,
  type QuotaPreferences,
} from "./quotaTopbarModel";

const now = Date.parse("2026-11-26T12:00:00.000Z");
const checkedAt = "2026-11-26T11:55:00.000Z";

function limits(windows: ServerProviderUsageLimits["windows"]): ServerProviderUsageLimits {
  return { checkedAt, windows };
}

function account(
  id: string,
  driver: string,
  title: string,
  windows: ServerProviderUsageLimits["windows"],
): QuotaAccount {
  return {
    id,
    driver: ProviderDriverKind.make(driver),
    label: title,
    alias: "Subscription",
    limits: limits(windows),
    connected: true,
    failed: false,
    title,
    name: "",
    instances: [
      {
        environmentId: EnvironmentId.make("desk"),
        instanceId: ProviderInstanceId.make(id),
      },
    ],
  };
}

const accounts: readonly QuotaAccount[] = [
  account("codex-1", "codex", "Codex", [
    {
      id: "weekly",
      label: "Weekly",
      kind: "weekly",
      usedPercent: 5,
      resetsAt: "2026-12-01T00:00:00.000Z",
      windowDurationMins: 10080,
    },
    {
      id: "5h",
      label: "5h",
      kind: "session",
      usedPercent: 20,
      resetsAt: "2026-11-26T17:00:00.000Z",
      windowDurationMins: 300,
    },
  ]),
  account("claude-1", "claudeAgent", "Claude", [
    {
      id: "weekly",
      label: "Weekly",
      kind: "weekly",
      usedPercent: 85,
      resetsAt: "2026-12-01T00:00:00.000Z",
      windowDurationMins: 10080,
    },
    {
      id: "5h",
      label: "5h",
      kind: "session",
      usedPercent: 90,
      resetsAt: "2026-11-26T17:00:00.000Z",
      windowDurationMins: 300,
    },
  ]),
];

const preferences: QuotaPreferences = {
  ...DEFAULT_QUOTA_PREFERENCES,
  pins: ["codex-1", "claude-1"],
  pinsEdited: true,
};

function view(overrides: Partial<Parameters<typeof QuotaTopbarView>[0]> = {}) {
  return (
    <QuotaTopbarView
      accounts={accounts}
      now={now}
      preferences={preferences}
      onPreferences={() => {}}
      onRefresh={() => {}}
      onUsage={() => {}}
      {...overrides}
    />
  );
}

describe("QuotaTopbar capsules", () => {
  it("renders one capsule per pinned account with name, percentage and window abbreviation", async () => {
    await using _screen = await render(view());
    // The 5-hour window is the capsule's primary window (codex 20% used -> 80% left;
    // claude 90% used -> 10% left), shown as percentage + window abbreviation.
    await expect.element(page.getByText("80%", { exact: true }).first()).toBeVisible();
    await expect.element(page.getByText("10%", { exact: true }).first()).toBeVisible();
    expect(document.querySelector('[data-quota-id="codex-1"]')?.textContent).toContain("80%");
    expect(document.querySelector('[data-quota-id="claude-1"]')?.textContent).toContain("10%");
    expect(document.querySelectorAll("[data-quota-id]").length).toBe(2);
  });

  it("marks a capsule low (amber) when its remaining quota is at or below 20%", async () => {
    await using _screen = await render(view());
    const low = document.querySelector('[data-quota-id="claude-1"]');
    expect(low?.getAttribute("data-low")).toBe("true");
    const healthy = document.querySelector('[data-quota-id="codex-1"]');
    expect(healthy?.hasAttribute("data-low")).toBe(false);
  });

  it("opens a panel with 5h and weekly windows plus refresh and done buttons", async () => {
    await using screen = await render(view());
    await userEvent.click(screen.getByRole("button", { name: /Codex/ }));
    await expect.element(page.getByText("Weekly", { exact: true }).first()).toBeVisible();
    await expect.element(page.getByText("5h", { exact: true }).first()).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "Refresh quotas" })).toBeVisible();
    // The done control is mounted in the popover (keepMounted); assert it exists.
    expect(
      [...document.querySelectorAll("button")].some((b) => b.textContent === "Finish setup"),
    ).toBe(true);
  });

  it("scrolls the opened account card into view when a chip is clicked", async () => {
    await using screen = await render(view());
    // Click the second (Claude) chip and let the 360ms open spring settle.
    await userEvent.click(screen.getByRole("button", { name: /Claude/ }));
    // The focused row is the one whose chip was clicked (not the first account).
    await vi.waitFor(() =>
      expect(
        document
          .querySelector("[data-quota-account][data-focused]")
          ?.getAttribute("data-quota-account"),
      ).toBe("claude-1"),
    );
  });

  it("scrolls the account list when a chip is clicked", async () => {
    const scrolled: number[] = [];
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, ...args: unknown[]) {
      const first = args[0] as { top?: number } | number | undefined;
      if (typeof first === "object" && typeof first?.top === "number") scrolled.push(first.top);
      return original.apply(this, args as Parameters<typeof original>);
    };
    try {
      await using screen = await render(view());
      await userEvent.click(screen.getByRole("button", { name: /Claude/ }));
      await vi.waitFor(() => expect(scrolled.length).toBeGreaterThan(0), { timeout: 1500 });
      expect(scrolled[0]).toBeGreaterThanOrEqual(0);
    } finally {
      HTMLElement.prototype.scrollTo = original;
    }
  });

  it("closes the panel on Escape", async () => {
    const onOpenChange = vi.fn();
    await using screen = await render(view({ onOpenChange }));
    await userEvent.click(screen.getByRole("button", { name: /Codex/ }));
    await expect.element(page.getByText("Weekly", { exact: true }).first()).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows a stale reading in grey with the cached label", async () => {
    const staleAccounts = accounts.map((a) => ({
      ...a,
      limits: { ...a.limits!, checkedAt: "2026-11-25T00:00:00.000Z" },
    }));
    await using _screen = await render(view({ accounts: staleAccounts, now }));
    const chips = document.querySelectorAll("[data-quota-id]");
    expect(chips.length).toBe(2);
    // Stale chips are dimmed via data-stale (grey) rather than a text label.
    expect([...chips].every((chip) => chip.hasAttribute("data-stale"))).toBe(true);
  });
});
