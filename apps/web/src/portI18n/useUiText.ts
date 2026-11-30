// React binding for the ported-feature copy layer. Re-renders when the app locale changes.
import { useLocale } from "gt-react";

import { readUiLocale, uiText, type UiLocale } from "./index";

export function useUiText(): (
  source: string,
  values?: Readonly<Record<string, unknown>>,
) => string {
  const locale = useLocale();
  const resolved: UiLocale = typeof locale === "string" && /^zh/i.test(locale) ? "zh-CN" : "en";
  // `useLocale` keeps this hook subscribed; `readUiLocale` stays for call sites without React.
  void readUiLocale;
  return (source, values) => uiText(source, values, resolved);
}
