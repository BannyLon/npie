// T3 Npie V9 Spotlight 高亮渲染：把模糊匹配到的字符用 <mark> 包起来。
// 与 spotlightMatch.ts 配套，供模型/命令搜索结果复用。
import { cn } from "~/lib/utils";
import { matchSpotlight } from "./spotlightMatch";
import "./npieComposerV9.css";

export function SpotlightHighlight(props: {
  text: string;
  query: string;
  className?: string;
}) {
  const match = matchSpotlight(props.query, props.text);
  if (!match) return <span className={props.className}>{props.text}</span>;
  return (
    <span className={props.className}>
      {match.segments.map((segment, index) =>
        segment.matched ? (
          <mark key={index} data-npie-spotlight-mark>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </span>
  );
}

/** 搜索无匹配时的占位样式钩子（供调用方统一淡出样式）。 */
export function spotlightMatchClass(matched: boolean): string {
  return cn("npie-spotlight-row", matched && "npie-spotlight-row--match");
}
