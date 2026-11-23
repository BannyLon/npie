// Reactive product name: 中文「T3 嗯哌」/ English「T3 Npie」follows the active UI locale.
import { useLocale } from "gt-react";

import { localizedAppBaseName } from "./branding";

export function useAppBaseName(): string {
  const locale = useLocale();
  return localizedAppBaseName(locale);
}

/** Short form used next to the T3 wordmark, which already renders the "T3" glyph. */
export function useAppShortName(): string {
  return useAppBaseName().replace(/^T3\s*/, "");
}
