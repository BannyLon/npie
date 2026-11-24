import { type ProviderDriverKind, type ProviderInstanceId } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { memo } from "react";
import { CheckIcon, StarIcon } from "lucide-react";
import { getDisplayModelName } from "./providerIconUtils";
import { ComboboxItem } from "../ui/combobox";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Kbd } from "../ui/kbd";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { cn } from "~/lib/utils";
import { modelPickerModelKey } from "./modelPickerKeys";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import { SpotlightHighlight } from "./SpotlightHighlight";
import type { ModelPickerQuota } from "./useModelPickerQuotas";

function ModelQuotaBadge({
  quota,
  compact = false,
}: {
  quota: ModelPickerQuota;
  /** Rows the user is not on: a bar per row would bury the conversation, so show only a warning. */
  compact?: boolean;
}) {
  const gt = useGT();
  const remaining = Math.max(0, Math.min(100, Math.round(quota.remainingPercent)));
  const critical = remaining < 20;
  const low = remaining < 40;
  const tone = critical
    ? "border-rose-500/45 bg-rose-500/12 text-rose-600 dark:text-rose-400"
    : low
      ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      : "border-border/70 bg-muted/60 text-muted-foreground";
  const fill = critical ? "bg-rose-500" : low ? "bg-amber-500" : "bg-emerald-500/85";
  const reset = quota.resetsAt ? new Date(quota.resetsAt).toLocaleString() : null;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full border px-1 py-px text-3xs leading-none tabular-nums",
              tone,
              critical && "motion-safe:animate-status-pulse",
            )}
            aria-label={gt("{percent}% remaining", { percent: remaining })}
          >
            {compact ? null : (
              <span className="relative block h-1 w-5 overflow-hidden rounded-full bg-muted-foreground/25">
                <span
                  className={cn("absolute inset-y-0 left-0 rounded-full transition-[width]", fill)}
                  style={{ width: `${remaining}%` }}
                />
              </span>
            )}
            {remaining}%
          </span>
        }
      />
      <TooltipPopup side="top" align="center">
        <span className="block text-xs">
          {gt("{percent}% remaining · {label}", {
            percent: remaining,
            label: quota.windowLabel,
          })}
        </span>
        {reset ? (
          <span className="mt-0.5 block text-3xs text-muted-foreground">
            {gt("Resets {when}", { when: reset })}
          </span>
        ) : null}
      </TooltipPopup>
    </Tooltip>
  );
}

export const ModelListRow = memo(function ModelListRow(props: {
  index: number;
  slug: string;
  name: string;
  subProvider?: string | undefined;
  instanceId: ProviderInstanceId;
  driverKind: ProviderDriverKind;
  providerDisplayName: string;
  providerAccentColor?: string | undefined;
  acpRegistryAgentId?: string | undefined;
  acpRegistryIconUrl?: string | undefined;
  isFavorite: boolean;
  /** In Favorites every row is starred, so the star shows only on hover. */
  favoriteStarOnHover?: boolean;
  isSelected: boolean;
  /** Marks this instance apart from another of the same provider. */
  showInstanceBadge: boolean;
  showNewBadge?: boolean;
  unavailable?: boolean;
  /** This model's own remaining quota; absent when the provider reports no per-model data. */
  quota?: ModelPickerQuota | undefined;
  /** Earned speed/price tag ("Ultrafast", "Low-cost", "Fast & Low-cost"); shown beside the quota capsule. */
  modelTagLabel?: string | null;
  jumpLabel?: string | null;
  disabledReason?: string | null;
  /** V9 Spotlight：模型搜索时对命中字符做模糊高亮。 */
  highlightQuery?: string | undefined;
  onToggleFavorite: (instanceId: ProviderInstanceId, slug: string) => void;
}) {
  const gt = useGT();
  const model = {
    slug: props.slug,
    name: props.name,
    subProvider: props.subProvider,
  };

  const row = (
    <ComboboxItem
      hideIndicator
      selectedFill={false}
      index={props.index}
      value={modelPickerModelKey(props.instanceId, props.slug)}
      disabled={Boolean(props.disabledReason)}
      className={cn(
        "group relative w-full !min-w-0 max-w-full cursor-pointer",
        props.disabledReason &&
          "data-disabled:pointer-events-auto data-disabled:cursor-not-allowed",
      )}
    >
      {/* One row shape in every tab: the logo names the provider, so Favorites needs no second line. */}
      <ProviderInstanceIcon
        driverKind={props.driverKind}
        displayName={props.providerDisplayName}
        accentColor={props.providerAccentColor}
        acpRegistryAgentId={props.acpRegistryAgentId}
        acpRegistryIconUrl={props.acpRegistryIconUrl}
        showBadge={props.showInstanceBadge}
        className="size-4"
        iconClassName="size-4"
        indicatorBackground="var(--popover)"
        badgeClassName="right-[-0.125rem] bottom-[-0.125rem] h-3 min-w-3 px-0.5 text-5xs"
      />
      <div className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <div
          className="min-w-0 truncate text-sm font-normal leading-snug"
          // Names the row in full on hover only when it is cut off.
          onPointerEnter={(event) => {
            const name = event.currentTarget;
            name.title = name.scrollWidth > name.clientWidth ? getDisplayModelName(model) : "";
          }}
        >
          {props.highlightQuery ? (
            <SpotlightHighlight
              text={getDisplayModelName(model)}
              query={props.highlightQuery}
            />
          ) : (
            getDisplayModelName(model)
          )}
          {/* The logo is decorative, so name the provider for screen readers. */}
          <span className="sr-only">, {props.providerDisplayName}</span>
        </div>
        {props.isSelected ? <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" /> : null}
        {/* The active model gets the full capsule; other rows stay quiet unless they run low. */}
        {props.quota && (props.isSelected || props.quota.remainingPercent < 40) ? (
          <ModelQuotaBadge quota={props.quota} compact={!props.isSelected} />
        ) : null}
        {props.modelTagLabel ? (
          <span
            className="shrink-0 rounded border border-emerald-500/40 bg-emerald-500/10 px-1 py-px text-3xs font-medium leading-none text-emerald-700 dark:text-emerald-400"
            title={props.modelTagLabel}
          >
            {props.modelTagLabel}
          </span>
        ) : null}
        {props.subProvider ? (
          <span className="min-w-0 shrink truncate text-xs text-muted-foreground/70">
            {props.subProvider}
          </span>
        ) : null}
        {props.showNewBadge ? (
          <span
            className="shrink-0 rounded border border-update/35 bg-update/15 px-0.5 py-px text-3xs font-bold uppercase leading-none tracking-wide text-update-foreground"
            aria-label={gt("New model")}
          >
            {gt("New", { $context: "badge on a newly added model" })}
          </span>
        ) : null}
        {props.unavailable ? (
          <Badge variant="outline" size="sm">
            <T context="badge on a model that cannot be selected">Unavailable</T>
          </Badge>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost-muted"
                onClick={(event) => {
                  event.stopPropagation();
                  props.onToggleFavorite(props.instanceId, props.slug);
                }}
                onKeyDown={(event) => {
                  event.stopPropagation();
                }}
                disabled={Boolean(props.disabledReason)}
                aria-label={props.isFavorite ? gt("Remove from favorites") : gt("Add to favorites")}
              >
                <StarIcon
                  className={cn(
                    "size-3.5 sm:size-3",
                    props.isFavorite && "fill-current text-warning",
                    (!props.isFavorite || props.favoriteStarOnHover) &&
                      "opacity-0 group-hover:opacity-100 group-data-highlighted:opacity-100 in-focus-visible:opacity-100 pointer-coarse:opacity-100",
                  )}
                />
              </Button>
            }
          />
          <TooltipPopup side="top" align="center">
            {props.isFavorite ? gt("Remove from favorites") : gt("Add to favorites")}
          </TooltipPopup>
        </Tooltip>
        {props.jumpLabel ? <Kbd>{props.jumpLabel}</Kbd> : null}
      </div>
    </ComboboxItem>
  );

  if (!props.disabledReason) {
    return row;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={row} />
      <TooltipPopup side="left" align="center">
        {props.disabledReason}
      </TooltipPopup>
    </Tooltip>
  );
});
