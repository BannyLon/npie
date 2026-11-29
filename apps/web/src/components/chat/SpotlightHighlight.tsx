// Npie V9 Spotlight 高亮渲染：把模糊匹配到的字符用 <mark> 包起来。
// 与 spotlightMatch.ts 配套，供模型/命令搜索结果复用。
import { matchSpotlight } from "./spotlightMatch";
import "./npieComposerV9.css";

export function SpotlightHighlight(props: { text: string; query: string; className?: string }) {
  const match = matchSpotlight(props.query, props.text);
  if (!match) return <span className={props.className}>{props.text}</span>;
  return (
    <span className={props.className}>
      {match.segments.map((segment) =>
        segment.matched ? (
          <mark key={segment.start} data-npie-spotlight-mark>
            {segment.text}
          </mark>
        ) : (
          <span key={segment.start}>{segment.text}</span>
        ),
      )}
    </span>
  );
}
