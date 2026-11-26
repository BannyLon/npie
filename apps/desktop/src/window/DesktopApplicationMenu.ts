import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import type { DesktopUpdateChannel } from "@t3tools/contracts";
import * as Electron from "electron";
import { msg } from "gt-i18n";

import { makeComponentLogger } from "../app/DesktopObservability.ts";
import * as ElectronApp from "../electron/ElectronApp.ts";
import * as ElectronDialog from "../electron/ElectronDialog.ts";
import * as ElectronMenu from "../electron/ElectronMenu.ts";
import * as DesktopEnvironment from "../app/DesktopEnvironment.ts";
import { applyLanguage, m, onLocaleChange } from "../i18n/messages.ts";
import * as DesktopClientSettings from "../settings/DesktopClientSettings.ts";
import * as DesktopUpdates from "../updates/DesktopUpdates.ts";
import { checkCommunityRelease } from "../updates/ReleaseWatch.ts";
import * as DesktopWindow from "./DesktopWindow.ts";

export class DesktopApplicationMenuActionError extends Schema.TaggedError<DesktopApplicationMenuActionError>()(
  "DesktopApplicationMenuActionError",
  {
    action: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Desktop menu action "${this.action}" failed.`;
  }
}

export class DesktopApplicationMenu extends Context.Service<
  DesktopApplicationMenu,
  {
    readonly configure: Effect.Effect<void>;
  }
>()("@t3tools/desktop/window/DesktopApplicationMenu") {}

type DesktopApplicationMenuRuntimeServices =
  | DesktopUpdates.DesktopUpdates
  | DesktopWindow.DesktopWindow
  | ElectronDialog.ElectronDialog;

const { logInfo: logUpdaterInfo } = makeComponentLogger("desktop-updater");

const { logError: logMenuError } = makeComponentLogger("desktop-menu");

const dispatchMenuAction = Effect.fn("desktop.menu.dispatchMenuAction")(function* (
  action: string,
): Effect.fn.Return<void, DesktopWindow.DesktopWindowError, DesktopWindow.DesktopWindow> {
  const desktopWindow = yield* DesktopWindow.DesktopWindow;
  yield* desktopWindow.dispatchMenuAction(action, {
    reveal: action !== "paste-as-text",
  });
});

const zoomMainWindow = Effect.fn("desktop.menu.zoomMainWindow")(function* (
  direction: DesktopWindow.MainWindowZoomDirection,
): Effect.fn.Return<void, never, DesktopWindow.DesktopWindow> {
  const desktopWindow = yield* DesktopWindow.DesktopWindow;
  yield* desktopWindow.zoomMain(direction);
});

const runMainContentsCommand = Effect.fn("desktop.menu.runMainContentsCommand")(function* (
  command: DesktopWindow.MainWindowContentsCommand,
): Effect.fn.Return<void, never, DesktopWindow.DesktopWindow> {
  const desktopWindow = yield* DesktopWindow.DesktopWindow;
  yield* desktopWindow.runMainContentsCommand(command);
});

const trackLabel = (channel: DesktopUpdateChannel) =>
  channel === "nightly"
    ? m(msg("Nightly", { $context: "release track" }))
    : m(msg("Stable", { $context: "release track" }));

/**
 * The manual check for a build that ships from source: ask the fork's GitHub releases and report.
 * Nothing is downloaded or installed, so the answer is always the release page.
 */
const checkCommunityReleaseFromMenu = Effect.fn("desktop.menu.checkCommunityRelease")(function* (
  appVersion: string,
) {
  const electronDialog = yield* ElectronDialog.ElectronDialog;
  const result = yield* Effect.promise(() => checkCommunityRelease({ currentVersion: appVersion }));

  if (result.status === "failed") {
    // The reason is translated; `message` stays in the log for support, never in the dialog.
    const detail =
      result.failureReason === "unconfigured"
        ? m(
            msg(
              "This build follows no release channel, so there is nothing to check. Builds from source update with git pull.",
            ),
          )
        : result.failureReason === "rate-limit"
          ? m(msg("GitHub is limiting how often this can be asked. Try again in a few minutes."))
          : result.failureReason === "no-data"
            ? m(msg("No commits or releases were found for {repository}."), {
                repository: result.repository,
              })
            : m(msg("Check your network connection and try again."));
    yield* electronDialog.showMessageBox({
      type: "warning",
      title: m(msg("Update check failed")),
      message: m(msg("Could not check for updates.")),
      detail,
      buttons: [m(msg("OK"))],
    });
    return;
  }

  const head = result.mainHead;

  if (result.status === "current") {
    yield* electronDialog.showMessageBox({
      type: "info",
      title: m(msg("You're up to date!")),
      message: head
        ? m(msg("Your checkout already has the newest commit on main."))
        : m(msg("Npie {version} is currently the newest version available."), {
            version: appVersion,
          }),
      detail: head ? `${result.repository} · main@${head.sha}` : result.repository,
      buttons: [m(msg("OK"))],
    });
    return;
  }

  const url = result.url;
  const work = result.upstreamWork;
  // Say what is waiting and whether it is worth acting on; a bare "there are commits" cannot be
  // acted on when upstream lands something most hours.
  const summary =
    work === undefined
      ? null
      : m(
          msg(
            "{features, plural, =0 {no new features} one {# new feature} other {# new features}} · {fixes, plural, =0 {no fixes} one {# fix} other {# fixes}}",
          ),
          { features: String(work.features), fixes: String(work.fixes) },
        );
  const verdict =
    result.recommendation === "update-now"
      ? m(msg("Worth updating: new features are waiting."))
      : m(msg("Nothing here needs you yet: upstream is only fixing bugs."));
  const { response } = yield* electronDialog.showMessageBox({
    type: "info",
    title: m(msg("Update available")),
    message: head
      ? verdict
      : m(msg("Npie {version} is available."), { version: result.version ?? "" }),
    detail: head
      ? [
          ...(summary === null ? [] : [summary]),
          ...(work !== undefined && work.featureTitles.length > 0
            ? [work.featureTitles.map((title) => `· ${title}`).join("\n")]
            : [head.title]),
          `${result.repository} · main@${head.sha}`,
          m(
            msg(
              "Run git pull in your checkout when you choose to. This build never overwrites your local changes.",
            ),
          ),
        ].join("\n\n")
      : m(
          msg(
            "This build is compiled from source, so automatic updates are disabled. Update manually.",
          ),
        ),
    buttons: [
      m(msg("Open commits", { $context: "button, opens the upstream commit list" })),
      m(msg("Later")),
    ],
    defaultId: 0,
    cancelId: 1,
  });
  if (response === 0 && url) {
    yield* Effect.promise(() => Electron.shell.openExternal(url));
  }
});

const checkForUpdatesFromMenu = Effect.gen(function* () {
  const updates = yield* DesktopUpdates.DesktopUpdates;
  const electronDialog = yield* ElectronDialog.ElectronDialog;
  const result = yield* updates.check("menu");
  const updateState = result.state;

  if (updateState.status === "up-to-date") {
    yield* electronDialog.showMessageBox({
      type: "info",
      title: m(msg("You're up to date!")),
      message: m(msg("Npie {version} is currently the newest version available."), {
        version: updateState.currentVersion,
      }),
      buttons: [m(msg("OK"))],
    });
  } else if (updateState.status === "available") {
    const { response } = yield* electronDialog.showMessageBox({
      type: "info",
      title: m(msg("Update available")),
      message:
        updateState.availableVersion === null
          ? m(msg("A new version of Npie is available."))
          : m(msg("Npie {version} is available."), { version: updateState.availableVersion }),
      detail: m(msg("You're running Npie {version}."), {
        version: updateState.currentVersion,
      }),
      buttons: [
        m(msg("Download", { $context: "button, downloads an app update" })),
        m(msg("Later")),
      ],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) yield* updates.download;
  } else if (updateState.status === "downloading") {
    yield* electronDialog.showMessageBox({
      type: "info",
      title: m(msg("Update downloading")),
      message:
        updateState.availableVersion === null
          ? m(msg("A new version of Npie is already downloading."))
          : m(msg("Npie {version} is already downloading."), {
              version: updateState.availableVersion,
            }),
      buttons: [m(msg("OK"))],
    });
  } else if (updateState.status === "downloaded") {
    const version = updateState.downloadedVersion ?? updateState.availableVersion;
    const { response } = yield* electronDialog.showMessageBox({
      type: "info",
      title: m(msg("Update ready")),
      message:
        version === null
          ? m(msg("A new version of Npie is ready to install."))
          : m(msg("Npie {version} is ready to install."), { version }),
      detail: m(msg("Npie will restart to install it. Any running tasks will be interrupted.")),
      buttons: [m(msg("Restart", { $context: "button, restarts the app" })), m(msg("Later"))],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) yield* updates.install;
  } else if (updateState.status === "error") {
    yield* electronDialog.showMessageBox({
      type: "warning",
      title: m(msg("Update check failed")),
      message: m(msg("Could not check for updates.")),
      detail:
        updateState.trackMismatch !== undefined
          ? m(
              msg(
                "This {build} build can't update from the {saved} track on its own. Switch the update track back to {build}, or use Review beside Update track to retry the switch to {saved}.",
              ),
              {
                build: trackLabel(updateState.trackMismatch.buildChannel),
                saved: trackLabel(updateState.channel),
              },
            )
          : (updateState.message ?? m(msg("An unknown error occurred. Please try again later."))),
      buttons: [m(msg("OK"))],
    });
  }
}).pipe(Effect.withSpan("desktop.menu.checkForUpdates"));

const handleCheckForUpdatesMenuClick = Effect.fn("desktop.menu.handleCheckForUpdatesClick")(
  function* (appVersion: string) {
    const updates = yield* DesktopUpdates.DesktopUpdates;
    const disabledReason = yield* updates.disabledReason;
    if (Option.isSome(disabledReason)) {
      yield* logUpdaterInfo("manual update check requested, but updates are disabled", {
        disabledReason: disabledReason.value,
      });
      // A source build has no feed to update from, so the menu falls back to the community check
      // rather than telling the user updates are unavailable.
      yield* checkCommunityReleaseFromMenu(appVersion);
      return;
    }

    // Opening a window before backend confirmation can strand it on failed auth bootstrap.
    const desktopWindow = yield* DesktopWindow.DesktopWindow;
    yield* desktopWindow.activate;
    yield* checkForUpdatesFromMenu;
  },
);

/** @public */
export const make = Effect.gen(function* () {
  const electronMenu = yield* ElectronMenu.ElectronMenu;
  const environment = yield* DesktopEnvironment.DesktopEnvironment;
  const electronApp = yield* ElectronApp.ElectronApp;
  const clientSettings = yield* Effect.serviceOption(DesktopClientSettings.DesktopClientSettings);
  const context = yield* Effect.context<DesktopApplicationMenuRuntimeServices>();
  const runPromise = Effect.runPromiseWith(context);
  const runFork = Effect.runForkWith(context);
  const runSync = Effect.runSyncWith(context);

  const runMenuEffect = <E>(
    action: string,
    effect: Effect.Effect<void, E, DesktopApplicationMenuRuntimeServices>,
  ) => {
    void runPromise(
      effect.pipe(
        Effect.annotateLogs({ action }),
        Effect.withSpan("desktop.menu.action"),
        Effect.catchCause((cause) => {
          const error = new DesktopApplicationMenuActionError({ action, cause });
          return logMenuError(error.message, { error });
        }),
      ),
    );
  };

  const configure = Effect.gen(function* () {
    const checkForUpdatesClick = () => {
      runMenuEffect("check-for-updates", handleCheckForUpdatesMenuClick(environment.appVersion));
    };
    const settingsClick = () => {
      runMenuEffect("open-settings", dispatchMenuAction("open-settings"));
    };
    const pasteAsTextClick = (
      _item: Electron.MenuItem,
      _window: Electron.BaseWindow | undefined,
      event: Electron.KeyboardEvent,
    ) => {
      if (event.triggeredByAccelerator === true) {
        // Chromium pastes this chord itself except on macOS. Paste synchronously there:
        // a renderer round trip can land after the terminal's own clipboard read.
        if (environment.platform === "darwin") {
          runSync(electronMenu.pasteAndMatchStyle);
        }
        return;
      }
      runMenuEffect("paste-as-text", dispatchMenuAction("paste-as-text"));
    };
    const zoomClick = (direction: DesktopWindow.MainWindowZoomDirection) => () => {
      runMenuEffect(`zoom-${direction}`, zoomMainWindow(direction));
    };
    const mainContentsClick = (command: DesktopWindow.MainWindowContentsCommand) => () => {
      runMenuEffect(command, runMainContentsCommand(command));
    };
    const template: Electron.MenuItemConstructorOptions[] = [];

    if (environment.platform === "darwin") {
      template.push({
        label: environment.displayName,
        submenu: [
          { role: "about", label: m(msg("About {appName}"), { appName: environment.displayName }) },
          {
            label: m(msg("Check for Community Updates...")),
            click: checkForUpdatesClick,
          },
          { type: "separator" },
          {
            label: m(msg("Settings...")),
            accelerator: "CmdOrCtrl+,",
            click: settingsClick,
          },
          { type: "separator" },
          { role: "services", label: m(msg("Services", { $context: "macOS app menu item" })) },
          { type: "separator" },
          { role: "hide", label: m(msg("Hide {appName}"), { appName: environment.displayName }) },
          { role: "hideOthers", label: m(msg("Hide Others")) },
          {
            role: "unhide",
            label: m(msg("Show All", { $context: "macOS app menu item, shows hidden apps" })),
          },
          { type: "separator" },
          { role: "quit", label: m(msg("Quit {appName}"), { appName: environment.displayName }) },
        ],
      });
    }

    template.push(
      {
        label: m(msg("File", { $context: "menu bar title" })),
        submenu: [
          ...(environment.platform === "darwin"
            ? []
            : [
                {
                  label: m(msg("Settings...")),
                  accelerator: "CmdOrCtrl+,",
                  click: settingsClick,
                },
                { type: "separator" as const },
              ]),
          {
            label: m(msg("Close Developer Tools")),
            accelerator: "CmdOrCtrl+W",
            visible: false,
            click: () => {
              Electron.webContents
                .getAllWebContents()
                .find((contents) => !contents.isDestroyed() && contents.isDevToolsFocused())
                ?.closeDevTools();
            },
          },
          // Cmd/Ctrl+W belongs to the renderer's tab close; it must never close the window.
          environment.platform === "darwin"
            ? { label: m(msg("Close Window")), click: (_item, window) => window?.close() }
            : {
                role: "quit",
                label:
                  environment.platform === "win32"
                    ? m(msg("Exit", { $context: "File menu item, quits the app" }))
                    : m(msg("Quit")),
              },
        ],
      },
      {
        label: m(msg("Edit", { $context: "menu bar title" })),
        submenu: [
          { role: "undo", label: m(msg("Undo", { $context: "Edit menu item" })) },
          { role: "redo", label: m(msg("Redo", { $context: "Edit menu item" })) },
          { type: "separator" },
          { role: "cut", label: m(msg("Cut", { $context: "Edit menu item" })) },
          { role: "copy", label: m(msg("Copy", { $context: "Edit menu item" })) },
          { role: "paste", label: m(msg("Paste", { $context: "Edit menu item" })) },
          {
            label: m(msg("Paste as Text")),
            accelerator: "CmdOrCtrl+Shift+V",
            click: pasteAsTextClick,
          },
          { role: "delete", label: m(msg("Delete", { $context: "Edit menu item" })) },
          { type: "separator" },
          { role: "selectAll", label: m(msg("Select All", { $context: "Edit menu item" })) },
          ...(environment.platform === "darwin"
            ? [
                { type: "separator" as const },
                {
                  label: m(msg("Speech", { $context: "menu, text-to-speech" })),
                  submenu: [
                    { role: "startSpeaking" as const, label: m(msg("Start Speaking")) },
                    { role: "stopSpeaking" as const, label: m(msg("Stop Speaking")) },
                  ],
                },
              ]
            : []),
        ],
      },
      {
        label: m(msg("View", { $context: "menu bar title" })),
        submenu: [
          /* Native reload/DevTools/zoom roles target focused guests; these commands must target the app. */
          {
            label: m(msg("Reload")),
            accelerator: "CmdOrCtrl+R",
            click: mainContentsClick("reload"),
          },
          {
            label: m(msg("Force Reload")),
            accelerator: "Shift+CmdOrCtrl+R",
            click: mainContentsClick("forceReload"),
          },
          {
            label: m(msg("Toggle Developer Tools")),
            accelerator: environment.platform === "darwin" ? "Alt+Command+I" : "Ctrl+Shift+I",
            click: mainContentsClick("toggleDevTools"),
          },
          { type: "separator" },
          { label: m(msg("Actual Size")), accelerator: "CmdOrCtrl+0", click: zoomClick("reset") },
          { label: m(msg("Zoom In")), accelerator: "CmdOrCtrl+=", click: zoomClick("in") },
          {
            label: m(msg("Zoom In")),
            accelerator: "CmdOrCtrl+Plus",
            visible: false,
            click: zoomClick("in"),
          },
          ...(environment.platform === "darwin"
            ? [
                {
                  label: m(msg("Zoom In")),
                  accelerator: "CmdOrCtrl+Shift+=",
                  visible: false,
                  click: zoomClick("in"),
                },
              ]
            : []),
          { label: m(msg("Zoom Out")), accelerator: "CmdOrCtrl+-", click: zoomClick("out") },
          // Keypad codes do not match number-row accelerators.
          {
            label: m(msg("Actual Size")),
            accelerator: "CmdOrCtrl+num0",
            visible: false,
            click: zoomClick("reset"),
          },
          {
            label: m(msg("Zoom In")),
            accelerator: "CmdOrCtrl+numadd",
            visible: false,
            click: zoomClick("in"),
          },
          {
            label: m(msg("Zoom Out")),
            accelerator: "CmdOrCtrl+numsub",
            visible: false,
            click: zoomClick("out"),
          },
          { type: "separator" },
          { role: "togglefullscreen", label: m(msg("Toggle Full Screen")) },
        ],
      },
      {
        // Electron's default Window submenu adds a Ctrl+W close role off macOS.
        role: "windowMenu",
        label: m(msg("Window", { $context: "menu bar title" })),
        submenu: [
          { role: "minimize", label: m(msg("Minimize", { $context: "Window menu item" })) },
          {
            role: "zoom",
            label: m(msg("Zoom", { $context: "Window menu item, resizes the window" })),
          },
          ...(environment.platform === "darwin"
            ? [
                { type: "separator" as const },
                { role: "front" as const, label: m(msg("Bring All to Front")) },
              ]
            : []),
        ],
      },
      {
        role: "help",
        label: m(msg("Help", { $context: "menu bar title" })),
        submenu: [
          {
            label: m(msg("Check for Community Updates...")),
            click: checkForUpdatesClick,
          },
        ],
      },
    );

    yield* electronMenu.setApplicationMenu(template);
  }).pipe(Effect.withSpan("desktop.menu.configure"));

  // Load the saved language before the first build so the menu never starts in English.
  const applySavedLanguage = Effect.gen(function* () {
    if (Option.isNone(clientSettings)) return;
    const saved = yield* clientSettings.value.get.pipe(Effect.orElseSucceed(() => Option.none()));
    if (Option.isSome(saved)) {
      yield* applyLanguage(saved.value.language).pipe(
        Effect.provideService(ElectronApp.ElectronApp, electronApp),
      );
    }
  });

  let rebuildsOnLocaleChange = false;
  return DesktopApplicationMenu.of({
    configure: applySavedLanguage.pipe(
      Effect.andThen(configure),
      Effect.tap(() =>
        Effect.sync(() => {
          if (rebuildsOnLocaleChange) return;
          rebuildsOnLocaleChange = true;
          onLocaleChange(() => runFork(configure));
        }),
      ),
    ),
  });
});

export const layer = Layer.effect(DesktopApplicationMenu, make);
