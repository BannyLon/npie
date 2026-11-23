// Welcome productivity cards: surface the skills the user reaches for most in this
// project so a fresh chat can start with one click. Ported and rebranded for T3 Npie.
import { useAtomValue } from "@effect/atom-react";
import { Atom } from "effect/reactivity";
import { BotIcon } from "lucide-react";
import { useEnvironmentProviders } from "~/state/environments";
import { environmentThreadDetails } from "~/state/threads";
import { useVisibleThreadShells } from "~/state/entities";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ScopedProjectRef, ScopedThreadRef } from "@t3tools/contracts";
import { useComposerDraftStore, type ComposerThreadTarget } from "~/composerDraftStore";
import { useUiText } from "~/portI18n/useUiText";

const recentMessages = Atom.family((key: string) =>
  Atom.make((get) => {
    const refs = JSON.parse(key) as ScopedThreadRef[];
    return refs.flatMap(
      (ref) =>
        get(environmentThreadDetails.threadAtom(ref))
          ?.projection.messages.filter((message) => message.role === "user")
          .map((message) => ({ role: message.role, text: message.text })) ?? [],
    );
  }),
);

function skillFrequency(
  messages: readonly { role: string; text: string }[],
  known: ReadonlySet<string>,
): ReadonlyArray<readonly [string, number]> {
  const counts = new Map<string, number>();
  for (const message of messages) {
    if (message.role !== "user") continue;
    for (const match of message.text.matchAll(/(?:^|\s)\$([a-zA-Z0-9][a-zA-Z0-9:_-]*)/g)) {
      const name = match[1];
      if (name && known.has(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return [...counts.entries()].toSorted((a, b) => b[1] - a[1]).slice(0, 3);
}

export function WelcomeBoostCards({
  project,
  target,
}: {
  readonly project: ScopedProjectRef | null;
  readonly target: ComposerThreadTarget;
}) {
  const uiText = useUiText();
  const threads = useVisibleThreadShells();
  const providers = useEnvironmentProviders();

  const recent = project
    ? threads
        .filter(
          (thread) =>
            thread.environmentId === project.environmentId &&
            thread.projectId === project.projectId &&
            !thread.deletedAt &&
            !thread.archivedAt,
        )
        .toSorted((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
        .slice(0, 12)
    : [];

  const skills = (project ? (providers.get(project.environmentId) ?? []) : [])
    .flatMap((provider) => provider.skills)
    .filter((skill) => skill.enabled && skill.userInvocable !== false);

  const messages = useAtomValue(
    recentMessages(JSON.stringify(recent.map((thread) => scopeThreadRef(thread.environmentId, thread.id)))),
  );
  const frequent = skillFrequency(messages, new Set(skills.map((skill) => skill.name)));

  if (!project || frequent.length === 0) return null;

  return (
    <section data-welcome-boost className="mt-5 flex flex-col gap-2">
      <h2 className="text-xs font-medium text-muted-foreground">
        {uiText("Frequent starters")}
      </h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {frequent.map(([name, count], index) => {
          const skill = skills.find((candidate) => candidate.name === name);
          return (
            <button
              key={name}
              type="button"
              aria-description={uiText("Used {count} times", { count })}
              className="welcome-boost-tile flex min-w-0 items-center gap-2 rounded-xl bg-card p-3 text-left shadow-sm"
              onClick={() => {
                const store = useComposerDraftStore.getState();
                const existing = store.getComposerDraft(target)?.prompt ?? "";
                store.setPrompt(target, existing ? `${existing} $${name} ` : `$${name} `);
                document.querySelector<HTMLElement>('[data-testid="composer-editor"]')?.focus();
              }}
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white"
                style={{
                  background: [
                    "linear-gradient(180deg,#ffb340,#ff8a00)",
                    "linear-gradient(180deg,#5ac8fa,#007aff)",
                    "linear-gradient(180deg,#c48cff,#8e44ec)",
                  ][index],
                }}
              >
                <BotIcon className="size-4" strokeWidth={1.7} />
              </span>
              <span className="min-w-0">
                <strong className="block truncate text-xs font-semibold">
                  {skill?.displayName ?? uiText("Use skill")}
                </strong>
                <small className="block truncate font-mono text-3xs text-muted-foreground">
                  ${name}
                </small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
