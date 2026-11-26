import { resolveLocale } from "@t3tools/client-runtime/locales";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";

import * as ElectronApp from "../electron/ElectronApp.ts";
import { DEFAULT_LOCALE, onLocaleChange, SUPPORTED_LOCALES } from "../i18n/messages.ts";
import * as DesktopClientSettings from "../settings/DesktopClientSettings.ts";
import * as DesktopAssets from "./DesktopAssets.ts";
import * as DesktopEnvironment from "./DesktopEnvironment.ts";
import * as DesktopUserData from "./DesktopUserData.ts";

const COMMIT_HASH_PATTERN = /^[0-9a-f]{7,40}$/i;
const COMMIT_HASH_DISPLAY_LENGTH = 12;

/**
 * The product name follows the in-app UI language, not the OS locale: an English UI on a
 * Chinese mac must read「Npie」in the menu bar, window title, About panel and sidebar.
 */
const APP_BASE_NAME_EN = "Npie";
const APP_BASE_NAME_ZH = "嗯哌";
const localizedBaseName = (locale: string): string =>
  /^zh\b/i.test(locale) ? APP_BASE_NAME_ZH : APP_BASE_NAME_EN;

const AppPackageMetadata = Schema.Struct({
  t3codeCommitHash: Schema.optional(Schema.String),
});
const decodeAppPackageMetadata = Schema.decodeEffect(Schema.fromJsonString(AppPackageMetadata));

export class DesktopAppIdentity extends Context.Service<
  DesktopAppIdentity,
  {
    readonly resolveUserDataPath: Effect.Effect<
      string,
      DesktopUserData.DesktopUserDataInitializationError
    >;
    readonly configure: Effect.Effect<void>;
  }
>()("@t3tools/desktop/app/DesktopAppIdentity") {}

const normalizeCommitHash = (value: string): Option.Option<string> => {
  const trimmed = value.trim();
  return COMMIT_HASH_PATTERN.test(trimmed)
    ? Option.some(trimmed.slice(0, COMMIT_HASH_DISPLAY_LENGTH).toLowerCase())
    : Option.none();
};

/** @public */
type AppIdentityRuntimeServices =
  | ElectronApp.ElectronApp
  | DesktopClientSettings.DesktopClientSettings;

export const make = Effect.gen(function* () {
  const assets = yield* DesktopAssets.DesktopAssets;
  const electronApp = yield* ElectronApp.ElectronApp;
  const environment = yield* DesktopEnvironment.DesktopEnvironment;
  const fileSystem = yield* FileSystem.FileSystem;
  const clientSettings = yield* Effect.serviceOption(DesktopClientSettings.DesktopClientSettings);
  const userDataContext = yield* Effect.context<FileSystem.FileSystem | Path.Path>();
  const runtimeContext = yield* Effect.context<AppIdentityRuntimeServices>();
  const runFork = Effect.runForkWith(runtimeContext);
  const commitHashCache = yield* Ref.make<Option.Option<Option.Option<string>>>(Option.none());
  const aboutVersion = yield* Ref.make("unknown");

  const resolveEmbeddedCommitHash = Effect.gen(function* () {
    const packageJsonPath = environment.path.join(environment.appRoot, "package.json");
    const raw = yield* fileSystem.readFileString(packageJsonPath).pipe(Effect.option);
    return yield* Option.match(raw, {
      onNone: () => Effect.succeed(Option.none<string>()),
      onSome: (value) =>
        decodeAppPackageMetadata(value).pipe(
          Effect.map((parsed) =>
            Option.fromNullishOr(parsed.t3codeCommitHash).pipe(Option.flatMap(normalizeCommitHash)),
          ),
          Effect.orElseSucceed(() => Option.none<string>()),
        ),
    });
  });

  const resolveAboutCommitHash = Effect.gen(function* () {
    const cached = yield* Ref.get(commitHashCache);
    if (Option.isSome(cached)) {
      return cached.value;
    }

    const override = Option.flatMap(environment.commitHashOverride, normalizeCommitHash);
    if (Option.isSome(override)) {
      yield* Ref.set(commitHashCache, Option.some(override));
      return override;
    }

    if (!environment.isPackaged) {
      const empty = Option.none<string>();
      yield* Ref.set(commitHashCache, Option.some(empty));
      return empty;
    }

    const commitHash = yield* resolveEmbeddedCommitHash;
    yield* Ref.set(commitHashCache, Option.some(commitHash));
    return commitHash;
  });

  const userDataPath = DesktopUserData.resolveUserDataPath(environment).pipe(
    Effect.provide(userDataContext),
  );

  /**
   * Resolve the active UI locale the same way `applyLanguage` does: a saved explicit language
   * wins; only "system" falls back to the OS preferred languages. This keeps the product name
   * in sync with the language the user actually sees in the interface.
   */
  const applyBrandName = Effect.gen(function* () {
    const preferred = yield* electronApp.preferredSystemLanguages;
    const saved = Option.isSome(clientSettings)
      ? yield* clientSettings.value.get.pipe(Effect.orElseSucceed(() => Option.none()))
      : Option.none();
    const language = Option.flatMap(saved, (settings) =>
      typeof settings.language === "string" && settings.language.trim() !== ""
        ? Option.some(settings.language)
        : Option.none(),
    );
    const locale = resolveLocale(
      Option.getOrElse(language, () => "system"),
      preferred,
      SUPPORTED_LOCALES,
      DEFAULT_LOCALE,
    );
    const baseName = localizedBaseName(locale);
    // Electron strips spaces but keeps parentheses in its User-Agent token, breaking Turnstile
    // in preview sessions, so keep the "Npie Dev" space-separated form here.
    yield* electronApp.setName(`${baseName} ${environment.branding.stageLabel}`);
    yield* electronApp.setAboutPanelOptions({
      applicationName: `${baseName} (${environment.branding.stageLabel})`,
      applicationVersion: environment.appVersion,
      version: yield* Ref.get(aboutVersion),
    });
  }).pipe(Effect.withSpan("desktop.appIdentity.applyBrandName"));

  const configure = Effect.gen(function* () {
    const commitHash = yield* resolveAboutCommitHash;
    yield* Ref.set(
      aboutVersion,
      Option.getOrElse(commitHash, () => "unknown"),
    );
    yield* applyBrandName;

    if (environment.platform === "win32") {
      yield* electronApp.setAppUserModelId(environment.appUserModelId);
    }

    // Packaged bundles carry their icon in Info.plist; setting it again overwrites the user's custom icon.
    if (environment.platform === "darwin" && !environment.isPackaged) {
      const iconPaths = yield* assets.iconPaths;
      yield* Option.match(iconPaths.png, {
        onNone: () => Effect.void,
        onSome: electronApp.setDockIcon,
      });
    }
  }).pipe(Effect.withSpan("desktop.appIdentity.configure"));

  // Renaming mid-session must follow a language switch in Settings, not wait for a relaunch.
  // Register once at service construction (configure runs twice during startup).
  yield* Effect.sync(() => {
    onLocaleChange(() => runFork(applyBrandName.pipe(Effect.ignore)));
  });

  return DesktopAppIdentity.of({
    resolveUserDataPath: userDataPath,
    configure,
  });
});

export const layer = Layer.effect(DesktopAppIdentity, make);
