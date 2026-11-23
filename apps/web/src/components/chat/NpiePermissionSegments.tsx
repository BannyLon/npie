// T3 Npie V9 输入台：三段式弹性权限滑块。
// 移植自社区 fork 的 InlinePermissions（V9 .perm-row / .seg-pill / .seg），
// 去掉原有品牌字样，i18n 改用目标工程的 portI18n 体系。
import type { RuntimeMode } from "@t3tools/contracts";
import { type ComponentProps, useLayoutEffect, useRef } from "react";

import { observeResize } from "~/lib/observeResize";
import { useUiText } from "~/portI18n/useUiText";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import type { RuntimeModeOption } from "./ComposerFooterControls";
import "./npieComposerV9.css";

/**
 * 四段式顺序，按 RuntimeMode 的放行等级从宽到严排列（full-access 3 → auto 2 →
 * auto-accept-edits 1 → approval-required 0）。早先只列三段、把当前生效模式补在末尾，
 * 结果「自动」和「自动接受编辑」会并排出现且顺序错乱，看起来像重复项。
 */
const V9_PERMISSION_ORDER: ReadonlyArray<RuntimeMode> = [
  "full-access",
  "auto",
  "auto-accept-edits",
  "approval-required",
];

function selectInlinePermissionOptions(
  options: ReadonlyArray<RuntimeModeOption>,
  runtimeMode: RuntimeMode,
): ReadonlyArray<RuntimeModeOption> {
  const byMode = new Map(options.map((option) => [option.mode, option]));
  const ordered: RuntimeModeOption[] = [];
  for (const mode of V9_PERMISSION_ORDER) {
    const found = byMode.get(mode);
    if (found) ordered.push(found);
  }
  if (!ordered.some((option) => option.mode === runtimeMode)) {
    const active = byMode.get(runtimeMode);
    if (active) ordered.push(active);
  }
  return ordered.length > 0 ? ordered : options;
}

function HintButton(props: ComponentProps<"button"> & { hint?: string | undefined }) {
  const { hint, children, ...buttonProps } = props;
  if (!hint) return <button {...buttonProps}>{children}</button>;
  return (
    <Tooltip>
      <TooltipTrigger render={<button {...buttonProps} />}>{children}</TooltipTrigger>
      <TooltipPopup side="top" className="max-w-56">
        {hint}
      </TooltipPopup>
    </Tooltip>
  );
}

/**
 * V9：权限作为始终可见的三段式滑块控件放在选择器底部。
 * 复用目标已有的 RuntimeModeOption 状态与 onChange，不重新实现权限切换逻辑。
 */
export function NpiePermissionSegments(props: {
  runtimeMode: RuntimeMode;
  options: ReadonlyArray<RuntimeModeOption>;
  onChange: (mode: RuntimeMode) => void;
}) {
  const uiText = useUiText();
  const segRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const mountedRef = useRef(false);
  const visibleOptions = selectInlinePermissionOptions(props.options, props.runtimeMode);

  // 用布局测量当前选中按钮，驱动 V9 滑动高亮块的位置。
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- 测量激活按钮以定位 V9 滑块 .seg-pill
  useLayoutEffect(() => {
    const seg = segRef.current;
    const pill = pillRef.current;
    if (!seg || !pill || visibleOptions.length === 0) return;

    const positionPill = (instant: boolean) => {
      const active =
        seg.querySelector<HTMLButtonElement>(
          `[data-composer-permission-option="${props.runtimeMode}"]`,
        ) ?? seg.querySelector<HTMLButtonElement>("[data-composer-permission-option]");
      if (!active || active.offsetWidth <= 0) {
        pill.style.opacity = "0";
        return;
      }
      if (instant) pill.style.transition = "none";
      pill.style.opacity = "1";
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
      if (instant) {
        void pill.offsetHeight;
        pill.style.transition = "";
      }
    };

    positionPill(!mountedRef.current);
    mountedRef.current = true;
    const stopObserve = observeResize(seg, () => positionPill(true));
    return stopObserve;
  }, [props.runtimeMode, visibleOptions.length]);

  if (visibleOptions.length === 0) return null;
  return (
    <div data-npie-perm-row>
      <span data-npie-perm-label>{uiText("Access (default stays out of the footer)")}</span>
      <div
        ref={segRef}
        role="radiogroup"
        aria-label={uiText("Permissions")}
        data-composer-permissions-segment
      >
        <span ref={pillRef} aria-hidden="true" data-npie-seg-pill />
        {visibleOptions.map((option, index) => {
          const checked = option.mode === props.runtimeMode;
          const disabled = Boolean(option.disabledReason);
          return (
            <HintButton
              key={option.mode}
              hint={option.disabledReason ?? option.description}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={disabled}
              data-npie-chip-on={checked || undefined}
              data-composer-permission-option={option.mode}
              tabIndex={checked ? 0 : -1}
              className="disabled:opacity-50"
              onClick={() => {
                if (!checked) props.onChange(option.mode);
              }}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                const step = event.key === "ArrowRight" ? 1 : -1;
                let nextIndex = index + step;
                while (visibleOptions[nextIndex]?.disabledReason) nextIndex += step;
                const next = visibleOptions[nextIndex];
                if (!next) return;
                event.preventDefault();
                event.stopPropagation();
                props.onChange(next.mode);
                const group = event.currentTarget.parentElement;
                requestAnimationFrame(() =>
                  group
                    ?.querySelector<HTMLButtonElement>(
                      `[data-composer-permission-option="${next.mode}"]`,
                    )
                    ?.focus(),
                );
              }}
            >
              {option.label}
            </HintButton>
          );
        })}
      </div>
    </div>
  );
}
