import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { findForMessageMatch, openThreadFindOnQuery } from "./chat/threadFindStore";
import {
  claimThreadOpen,
  nextShownOrder,
  type EnvironmentThreadSearchMatch,
  type ShownOrder,
} from "@t3tools/client-runtime/state/thread-search";
import {
  foldSearchQuery,
  PALETTE_MESSAGE_LIMIT,
  pickedQuery,
  rankMessageMatches,
  scoreThreadSearch,
} from "@t3tools/shared/paletteSearch";
import { requestSpotlightMatch } from "./chat/spotlightMatchBus";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { useNavigate } from "@tanstack/react-router";
import { MessageSquareIcon } from "lucide-react";
import { createContext, use, useState } from "react";
import { useGT, useMessages } from "gt-react";

import {
  applyProviderInstanceSettings,
  deriveProviderInstanceEntries,
  type ProviderInstanceEntry,
} from "../providerInstances";
import { useVisibleThreadShells } from "../state/entities";
import {
  useEnvironmentProviders,
  useEnvironments,
  usePrimaryEnvironmentId,
} from "../state/environments";
import { useThreadSearch } from "../state/queries";
import { primaryServerProvidersAtom } from "../state/server";
import { threadEnvironment } from "../state/threads";
import { useStableCallback } from "../hooks/useStableCallback";
import { useAtomCommand } from "../state/use-atom-command";
import { buildThreadRouteParams } from "../threadRoutes";
import { formatRelativeTimeLabel } from "../timestampFormat";
import type { SidebarThreadSummary } from "../types";
import { buildThreadActionItems, ITEM_ICON_CLASS } from "./CommandPalette.logic";
import type { CommandPaletteActionItem } from "./CommandPalette.logic";
import { useEnvironmentLookups, useProjectLookups } from "./CommandPaletteLookups";
import { ThreadCommandSubtitle } from "./ThreadCommandSubtitle";
import {
  ThreadRowLeadingStatus,
  ThreadRowTrailingStatus,
  ThreadSearchPullRequestNumber,
} from "./ThreadStatusIndicators";

function useProviderEntryByEnvironmentAndInstanceId() {
  const { environments } = useEnvironments();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const providers = useAtomValue(primaryServerProvidersAtom);
  const providersByEnvironment = useEnvironmentProviders();
  return new Map<string, ProviderInstanceEntry>(
    environments.flatMap((environment) => {
      const serverConfig = environment.serverConfig;
      const derived = deriveProviderInstanceEntries(
        providersByEnvironment.get(environment.environmentId) ??
          (environment.environmentId === primaryEnvironmentId ? providers : []),
      );
      const entries = serverConfig
        ? applyProviderInstanceSettings(derived, serverConfig.settings, null)
        : derived;
      return entries.map(
        (entry) => [`${environment.environmentId}:${entry.instanceId}`, entry] as const,
      );
    }),
  );
}

/**
 * The query thread rows match a pull request number against. A context, so typing re-renders
 * only the number, not every thread row.
 */
export const CommandPaletteThreadQueryContext = createContext("");

function PaletteThreadPullRequestNumber({ thread }: { thread: SidebarThreadSummary }) {
  return (
    <ThreadSearchPullRequestNumber
      thread={thread}
      query={use(CommandPaletteThreadQueryContext)}
      settled={thread.settledOverride === "settled"}
    />
  );
}

function useConnectedThreadSearch(query: string) {
  const { environments } = useEnvironments();
  const { projectEnvironmentLocationById } = useEnvironmentLookups();
  const environmentIds: ReadonlyArray<EnvironmentId> = environments
    .filter((environment) => environment.connection.phase === "connected")
    .map((environment) => environment.environmentId);
  // The palette matches environment names when there are several; older rows must match the same.
  const environmentLabels =
    environments.length > 1
      ? Object.fromEntries(
          environmentIds.flatMap((environmentId) => {
            const label = projectEnvironmentLocationById.get(environmentId)?.label;
            return label === undefined || label === null ? [] : [[environmentId, label]];
          }),
        )
      : undefined;
  return useThreadSearch(
    environmentIds,
    query,
    environmentLabels === undefined ? {} : { environmentLabels },
  );
}

type PaletteActiveThread = {
  readonly environmentId: EnvironmentId;
  readonly id: ThreadId;
};

/**
 * Every visible thread as a palette item. Its own hook, so the rows are cached on the
 * threads alone and keep their identity while the query changes.
 */
function useThreadActionItems(input: {
  readonly activeThread: PaletteActiveThread | null;
  readonly runThread: (thread: SidebarThreadSummary) => Promise<void>;
}) {
  const { activeThread, runThread } = input;
  const messages = useMessages();
  const gt = useGT();
  const threads = useVisibleThreadShells();
  const { environments } = useEnvironments();
  const { projectEnvironmentLocationById } = useEnvironmentLookups();
  const providerEntryByEnvironmentAndInstanceId = useProviderEntryByEnvironmentAndInstanceId();
  const { projectByKey } = useProjectLookups();
  return buildThreadActionItems(
    {
      threads,
      ...(environments.length > 1
        ? {
            environmentLabelOf: (thread: (typeof threads)[number]) =>
              projectEnvironmentLocationById.get(thread.environmentId)?.label ?? null,
          }
        : {}),
      ...(activeThread ? { activeThread } : {}),
      projectByKey,
      icon: <MessageSquareIcon className={ITEM_ICON_CLASS} />,
      renderLeadingContent: (thread) => <ThreadRowLeadingStatus thread={thread} />,
      renderTrailingContent: (thread) => (
        <>
          <PaletteThreadPullRequestNumber thread={thread} />
          <ThreadRowTrailingStatus thread={thread} />
        </>
      ),
      renderDescription: (thread, { projectTitle }) => {
        const modelInstanceId =
          thread.runtime?.providerInstanceId ?? thread.modelSelection.instanceId;
        const providerEntry =
          providerEntryByEnvironmentAndInstanceId.get(
            `${thread.environmentId}:${modelInstanceId}`,
          ) ?? null;
        return (
          <ThreadCommandSubtitle
            project={projectByKey.get(`${thread.environmentId}:${thread.projectId}`) ?? null}
            projectTitle={projectTitle ?? null}
            environmentLabel={
              projectEnvironmentLocationById.get(thread.environmentId)?.label ??
              gt({ context: "machine location" })`Remote`
            }
            branch={thread.branch}
            worktreePath={thread.worktreePath}
            isCurrent={
              thread.id === activeThread?.id && thread.environmentId === activeThread.environmentId
            }
            driverKind={providerEntry?.driverKind ?? null}
            providerDisplayName={
              thread.runtime?.providerName ?? providerEntry?.displayName ?? modelInstanceId
            }
            acpRegistryAgentId={providerEntry?.acpRegistryAgentId}
            acpRegistryIconUrl={providerEntry?.acpRegistryIconUrl}
          />
        );
      },
      runThread,
    },
    messages,
  );
}

/**
 * Every visible thread as a palette item, plus, for a non-empty
 * `threadSearchQuery`, the threads whose messages match, best first.
 */
export function useCommandPaletteThreadItems(input: {
  readonly activeThread: PaletteActiveThread | null;
  readonly threadSearchQuery: string;
  readonly hasInteractedWithResults?: boolean;
}) {
  const { activeThread, threadSearchQuery, hasInteractedWithResults = false } = input;
  const messages = useMessages();
  const navigate = useNavigate();
  const messageSearch = useConnectedThreadSearch(threadSearchQuery);
  const visitThread = useAtomCommand(threadEnvironment.visit, { reportFailure: false });
  // Spotlight rows need the same shell list and project titles the action items use.
  const threads = useVisibleThreadShells();
  const { projectByKey } = useProjectLookups();
  // Ranking is relative to when the palette opened, so rows do not reorder as time passes.
  const [now] = useState(() => Date.now());
  // Rows already shown keep their places when a slower environment answers.
  const [shownOrder, setShownOrder] = useState<ShownOrder | null>(null);
  // Reads the query when picked, so the rows need not be rebuilt on every keystroke.
  const runThread = useStableCallback(async (thread: SidebarThreadSummary) => {
    // A pick sends its open with the query, always, so the server records
    // it; the thread view then skips its own open. The open thread is no pick.
    const isOpen =
      activeThread?.environmentId === thread.environmentId && activeThread.id === thread.id;
    if (threadSearchQuery.trim().length > 0 && !threadSearchQuery.startsWith(">") && !isOpen) {
      claimThreadOpen(thread.environmentId, thread.id, Date.now());
    }
    if (
      threadSearchQuery.trim().length > 0 &&
      !threadSearchQuery.startsWith(">") &&
      thread.lastVisitedAt !== undefined &&
      !isOpen
    ) {
      void visitThread({
        environmentId: thread.environmentId,
        input: {
          threadId: thread.id,
          visitedAt: thread.updatedAt,
          opened: true,
          searchQuery: pickedQuery(threadSearchQuery),
        },
      });
    }
    await navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(scopeThreadRef(thread.environmentId, thread.id)),
    });
  });
  const threadItems = useThreadActionItems({ activeThread, runThread });

  const itemByValue = new Map(threadItems.map((item) => [item.value, item]));
  const itemForMatch = (match: EnvironmentThreadSearchMatch) =>
    itemByValue.get(`thread:${match.environmentId}:${match.threadId}`);
  const rankedMessageItems = rankMessageMatches(
    messageSearch.matches,
    (match) => itemForMatch(match)?.threadSearch,
    foldSearchQuery(threadSearchQuery),
    now,
    { withoutTitleMatches: true },
  ).flatMap((match) => {
    const item = itemForMatch(match);
    if (!item) return [];
    // The snippet replaces the project line, so a message row is as tall as a title row.
    const { description: _description, ...rest } = item;
    return [
      {
        ...rest,
        // When the matching message was written, not when the thread last moved.
        ...(match.messageCreatedAt
          ? { timestamp: formatRelativeTimeLabel(match.messageCreatedAt, undefined, messages) }
          : {}),
        threadContentMatch: {
          source: match.source,
          snippet: match.snippet,
          query: messageSearch.query,
        },
        // Opens the thread with find on the word at the matched message, so it is in view.
        run: async () => {
          await item.run();
          openThreadFindOnQuery(
            scopedThreadKey(scopeThreadRef(match.environmentId, match.threadId)),
            findForMessageMatch(match, messageSearch.query),
          );
        },
      },
    ];
  });

  const order = nextShownOrder(
    shownOrder,
    messageSearch.query,
    rankedMessageItems.map((item) => item.value),
    PALETTE_MESSAGE_LIMIT,
    { locked: hasInteractedWithResults || messageSearch.isSettled },
  );
  if (order !== shownOrder) setShownOrder(order);
  const messageItemByValue = new Map(rankedMessageItems.map((item) => [item.value, item]));
  const threadMessageItems = order.keys
    .slice(0, order.shown)
    .flatMap((value) => messageItemByValue.get(value) ?? []);

  // Spotlight: one row per conversation that matched by title or by a message,
  // scored so every group ranks together, and tagged with its conversation so
  // the palette can fold a thread's turns and subtasks under one row.
  const spotlightQuery = foldSearchQuery(threadSearchQuery);
  const bestMessageByKey = new Map<string, EnvironmentThreadSearchMatch>();
  for (const match of messageSearch.matches) {
    const key = scopedThreadKey(scopeThreadRef(match.environmentId, match.threadId));
    const best = bestMessageByKey.get(key);
    if (!best || searchRank(match) > searchRank(best)) bestMessageByKey.set(key, match);
  }
  const shellByKey = new Map(
    threads.map((thread) => [
      scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id)),
      thread,
    ]),
  );
  const familyByRoot = new Map<string, Array<(typeof threads)[number]>>();
  for (const thread of threads) {
    const rootKey = `${thread.environmentId}:${thread.lineage?.rootThreadId ?? thread.id}`;
    const members = familyByRoot.get(rootKey);
    if (members) members.push(thread);
    else familyByRoot.set(rootKey, [thread]);
  }
  const threadItemsForSearch: CommandPaletteActionItem[] = threadItems.flatMap((item) => {
    const ref = item.threadRef;
    if (!ref) return [];
    const key = scopedThreadKey(ref);
    const titleMatch =
      spotlightQuery.length > 0 && item.threadSearch
        ? scoreThreadSearch(spotlightQuery, item.threadSearch, now, { typos: true })
        : null;
    const messageMatch = bestMessageByKey.get(key);
    if (!titleMatch && !messageMatch) return [];
    const shell = shellByKey.get(key);
    const rootThreadId = shell?.lineage?.rootThreadId ?? ref.threadId;
    const familyKey = `${ref.environmentId}:${rootThreadId}`;
    const root = shellByKey.get(scopedThreadKey(scopeThreadRef(ref.environmentId, rootThreadId)));
    const related: CommandPaletteActionItem[] = (familyByRoot.get(familyKey) ?? [])
      .filter((member) => member.id !== ref.threadId)
      .toSorted((left, right) => searchRecencyOf(right) - searchRecencyOf(left))
      .slice(0, 5)
      .map((member) => ({
        kind: "action",
        value: `thread:${member.environmentId}:${member.id}`,
        threadRef: { environmentId: member.environmentId, threadId: member.id },
        searchTerms: [member.title],
        title: member.title,
        description: projectByKey.get(`${member.environmentId}:${member.projectId}`)?.title ?? "",
        icon: <MessageSquareIcon className={ITEM_ICON_CLASS} />,
        run: async () => {
          await navigate({
            to: "/$environmentId/$threadId",
            params: buildThreadRouteParams(scopeThreadRef(member.environmentId, member.id)),
          });
        },
      }));
    const find =
      messageMatch?.messageId && messageSearch.query
        ? findForMessageMatch(messageMatch, messageSearch.query)
        : null;
    // A title match outranks a snippet match of the same quality, so "New thread"
    // stays a conversation hit and not only a message one.
    const titleScore =
      titleMatch === null
        ? 0
        : titleMatch.quality * 1000 + (titleMatch.pickedAt === undefined ? 0 : 250);
    const messageScore =
      messageMatch === undefined
        ? 0
        : (messageMatch.quality ?? 1) * 900 + Math.min(messageMatch.hits ?? 1, 9) * 10;
    return [
      {
        ...item,
        searchScore: Math.max(titleScore, messageScore),
        searchRecency: searchRecencyOf(shell),
        searchFamilyKey: familyKey,
        ...(root === undefined || related.length === 0 ? {} : { searchFamilyTitle: root.title }),
        ...(shell?.lineage?.relationshipToParent === "subagent" ? { searchSubagent: true } : {}),
        ...(related.length === 0 ? {} : { searchRelatedItems: related }),
        ...(messageMatch === undefined
          ? {}
          : {
              threadContentMatch: {
                source: messageMatch.source,
                snippet: messageMatch.snippet,
                query: messageSearch.query,
              },
            }),
        // Opens the thread with find on the word at the matched message, so the
        // hit is in view rather than merely the conversation.
        ...(find === null
          ? {}
          : {
              run: async () => {
                requestSpotlightMatch({
                  thread: ref,
                  query: find.query,
                  ...(find.start === undefined ? {} : { start: find.start }),
                });
                await item.run();
              },
            }),
      },
    ];
  });

  return {
    threadItems,
    threadItemsForSearch,
    threadMessageItems,
    now,
    isSearchPending: messageSearch.isPending,
    isSearchFailed: messageSearch.failed,
  };
}

/** A message match's worth: whole words first, then how many messages match. */
function searchRank(match: EnvironmentThreadSearchMatch): number {
  return (match.quality ?? 1) * 100 + Math.min(match.hits ?? 1, 9);
}

/** When a conversation last moved, so equal matches list the freshest first. */
function searchRecencyOf(
  thread: { readonly updatedAt?: string; readonly latestUserMessageAt?: string | null } | undefined,
): number {
  if (!thread) return 0;
  const at = Date.parse(thread.latestUserMessageAt ?? thread.updatedAt ?? "");
  return Number.isFinite(at) ? at : 0;
}
