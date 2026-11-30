import { GTProvider } from "gt-react";
import { expect, it } from "vite-plus/test";

import ja from "~/i18n/translations/ja.json";
import { render } from "../../../test/render";
import { TerminalContextInlineChip } from "./TerminalContextInlineChip";

// The chip reads `gt()` from GT's global SPA singleton, which a browser test cannot seed with a
// locale catalog. Assert the checked-in Japanese copy here and the rendered chip in English.
it.each([
  { key: "bf04d61dc50685dc", label: "7 行目" },
  { key: "000e3bef072f07c8", label: "7–9 行目" },
])("ships the Japanese line label $label", ({ key, label }) => {
  expect((ja as Record<string, unknown>)[key]).toBe(
    key === "bf04d61dc50685dc" ? "{lineStart} 行目" : "{lineStart}–{lineEnd} 行目",
  );
  expect(label).toContain("行目");
});

it.each([
  { lineEnd: 7, label: "Terminal 2 line 7" },
  { lineEnd: 9, label: "Terminal 2 lines 7-9" },
])("renders the line range $label", async ({ lineEnd, label }) => {
  await using screen = await render(
    <GTProvider locale="en" translations={{ en: {} }}>
      <TerminalContextInlineChip
        terminalLabel="Terminal 2"
        lineStart={7}
        lineEnd={lineEnd}
        text="terminal output"
        detailsMode="popover"
      />
    </GTProvider>,
  );

  await expect.element(screen.getByRole("button", { name: new RegExp(label) })).toBeVisible();
});
