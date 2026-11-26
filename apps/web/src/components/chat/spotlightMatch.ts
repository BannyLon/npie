// Npie V9 Spotlight：模型/命令搜索的模糊匹配与高亮分段。
// 纯函数，无 React / i18n 依赖，可同时用于命令面板与模型选择器。
import { normalizeSearchText } from "../../lib/utils";

export interface SpotlightSegment {
  readonly text: string;
  readonly matched: boolean;
  /** Offset of this segment in the original text; stable, so it doubles as a render key. */
  readonly start: number;
}

export interface SpotlightMatch {
  readonly score: number;
  readonly segments: ReadonlyArray<SpotlightSegment>;
}

/**
 * 子序列模糊匹配：query 的字符按顺序出现在 text 中即命中。
 * 连续命中、词首命中、前缀命中都会加分；未命中返回 null。
 */
export function matchSpotlight(query: string, text: string): SpotlightMatch | null {
  const needle = normalizeSearchText(query);
  const haystack = normalizeSearchText(text);
  if (!needle) return { score: 0, segments: [{ text, matched: false, start: 0 }] };

  const hit = new Array<boolean>(text.length).fill(false);
  let score = 0;
  let h = 0;
  let streak = 0;
  for (let n = 0; n < needle.length; n++) {
    const char = needle[n];
    if (char === " ") continue;
    let found = -1;
    for (let i = h; i < haystack.length; i++) {
      if (haystack[i] === char) {
        found = i;
        break;
      }
    }
    if (found < 0) return null;
    if (found === 0 || haystack[found - 1] === " ") score += 4;
    streak = found === h && streak > 0 ? streak + 1 : 1;
    score += 1 + Math.min(streak, 5);
    hit[found] = true;
    h = found + 1;
  }
  if (haystack.startsWith(needle)) score += 8;

  const segments: SpotlightSegment[] = [];
  let buffer = "";
  let bufferMatched = false;
  for (let i = 0; i < text.length; i++) {
    const matched = hit[i] ?? false;
    if (buffer && matched !== bufferMatched) {
      segments.push({ text: buffer, matched: bufferMatched, start: i - buffer.length });
      buffer = "";
    }
    buffer += text[i];
    bufferMatched = matched;
  }
  if (buffer) {
    segments.push({ text: buffer, matched: bufferMatched, start: text.length - buffer.length });
  }
  return { score, segments };
}

/** 仅取分数，用于排序（比 matchSpotlight 少一次分段构造）。 */
export function spotlightScore(query: string, text: string): number {
  return matchSpotlight(query, text)?.score ?? -1;
}
