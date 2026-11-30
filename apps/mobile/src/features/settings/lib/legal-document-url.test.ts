import { describe, expect, it } from "vite-plus/test";

import { isLegalDocumentUrl, LEGAL_URL } from "./legal-document-url";

describe("isLegalDocumentUrl", () => {
  it.each(["https://example.com/legal", "javascript:alert(1)"])(
    "rejects a URL outside the legal-document allowlist: %s",
    (url) => {
      expect(isLegalDocumentUrl(url)).toBe(false);
    },
  );

  it("serves every legal document from the project's own site", () => {
    expect(LEGAL_URL).toMatch(/^https:\/\/npie\.net\//);
    expect(isLegalDocumentUrl(LEGAL_URL)).toBe(true);
  });
});
