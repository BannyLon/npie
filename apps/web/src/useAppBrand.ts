// Reactive product name: 中文「嗯哌」/ English「Npie」follows the active UI locale.
import { useLocale } from "gt-react";

import { localizedAppBaseName } from "./branding";

export function useAppBaseName(): string {
  const locale = useLocale();
  return localizedAppBaseName(locale);
}

/**
 * Short form used next to the wordmark. The mark already renders the Nπ glyph,
 * so the brand name is shown on its own.
 */
export function useAppShortName(): string {
  return useAppBaseName();
}
