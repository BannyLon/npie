// Compatibility layer for ported features that were written against the community fork's
// `uiText(...)` API. Kept separate from the app's gt-react i18n so neither system interferes.
// Locale follows the app's active GT locale; copy comes from the small ported-feature catalog.
import { getActiveLocale } from "../i18n/messages";
import { portZhCN } from "./catalog";

export type UiLocale = "zh-CN" | "en";

export function readUiLocale(): UiLocale {
  return getActiveLocale().toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export function writeUiLocale(locale: UiLocale): void {
  // The app owns locale persistence through gt-react; this is a no-op kept for API parity.
  void locale;
}

export function uiText(
  source: string,
  values?: Readonly<Record<string, unknown>>,
  locale: UiLocale = readUiLocale(),
): string {
  const translated = locale === "zh-CN" ? (portZhCN[source] ?? source) : source;
  if (!values) return translated;
  return translated.replace(/\{([A-Za-z0-9_]+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : placeholder,
  );
}
