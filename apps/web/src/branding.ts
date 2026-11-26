import type { DesktopAppBranding } from "@t3tools/contracts";
import {
  formatAppDisplayName,
  resolveHostedAppChannelLabel,
  resolveWebAppStageLabel,
} from "./branding.logic";

function readInjectedDesktopAppBranding(): DesktopAppBranding | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.desktopBridge?.getAppBranding() ?? null;
}

const injectedDesktopAppBranding = readInjectedDesktopAppBranding();
const hostedAppChannel = import.meta.env.VITE_HOSTED_APP_CHANNEL?.trim().toLowerCase();

export const HOSTED_APP_CHANNEL =
  hostedAppChannel === "latest" || hostedAppChannel === "nightly" ? hostedAppChannel : null;
export const HOSTED_APP_CHANNEL_LABEL = resolveHostedAppChannelLabel(HOSTED_APP_CHANNEL);
export const APP_BASE_NAME = injectedDesktopAppBranding?.baseName ?? "Npie";

/**
 * The product has two official names: 中文「嗯哌」/ English「Npie」.
 * UI copy follows the active interface language, so read the localized name from the locale
 * rather than from the injected (always English) bundle name.
 */
export const APP_BASE_NAME_EN = "Npie";
export const APP_BASE_NAME_ZH = "嗯哌";

export function localizedAppBaseName(locale: string | null | undefined): string {
  const isChinese = typeof locale === "string" && /^zh\b/i.test(locale.trim());
  return isChinese ? APP_BASE_NAME_ZH : APP_BASE_NAME_EN;
}
export const APP_STAGE_LABEL =
  injectedDesktopAppBranding?.stageLabel ??
  resolveWebAppStageLabel({
    hostedAppChannel: HOSTED_APP_CHANNEL,
    development: import.meta.env.DEV,
  });
export const APP_DISPLAY_NAME =
  injectedDesktopAppBranding?.displayName ??
  formatAppDisplayName({ baseName: APP_BASE_NAME, stageLabel: APP_STAGE_LABEL });
export const APP_VERSION = import.meta.env.APP_VERSION || "0.0.0";
/**
 * Where a self-hosted deployment publishes its desktop build, and how another computer installs
 * this app. Both are deployment-specific, so they stay null unless the operator sets them; the
 * UI hides the corresponding actions rather than sending people to another product's download.
 */
export const DESKTOP_DOWNLOAD_URL =
  (import.meta.env.VITE_NPIE_DOWNLOAD_URL as string | undefined)?.trim() || null;
export const CLI_INSTALL_COMMAND =
  (import.meta.env.VITE_NPIE_INSTALL_COMMAND as string | undefined)?.trim() || null;
