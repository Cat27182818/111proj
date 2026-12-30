import type {
  AnalyzeResponseDto,
  AnalyzeResult,
  HistoryItem,
  HistoryItemDto,
  SentimentLabel,
  SentimentTone,
} from "./types";

export const SENTIMENT_LABELS: readonly SentimentLabel[] = ["偏积极", "偏消极", "中性"];

export function isSentimentLabel(value: unknown): value is SentimentLabel {
  return typeof value === "string" && (SENTIMENT_LABELS as readonly string[]).includes(value);
}

export function normalizeLabel(value: string): SentimentLabel {
  return isSentimentLabel(value) ? value : "中性";
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function scorePercent(value: number): number {
  return Math.round(clampScore(value) * 100);
}

export function formatScore(value: number): string {
  return clampScore(value).toFixed(2);
}

export function sentimentTone(label: SentimentLabel): SentimentTone {
  if (label === "偏积极") return "positive";
  if (label === "偏消极") return "negative";
  return "neutral";
}

export function labelDescription(label: SentimentLabel): string {
  switch (label) {
    case "偏积极":
      return "整体情绪偏暖，文字里带着积极与肯定的意味。";
    case "偏消极":
      return "整体情绪偏冷，文字里流露出低落或不满。";
    default:
      return "正负情绪比较均衡，整体读起来平稳克制。";
  }
}

export const LABEL_BADGE_CLASS: Record<SentimentLabel, string> = {
  偏积极: "border-accent/25 bg-accent-soft text-accent",
  偏消极: "border-calm/25 bg-calm-soft text-calm",
  中性: "border-gold/25 bg-gold-soft text-gold",
};

export const LABEL_DOT_CLASS: Record<SentimentLabel, string> = {
  偏积极: "bg-accent",
  偏消极: "bg-calm",
  中性: "bg-gold",
};

export function mapAnalyzeResponse(dto: AnalyzeResponseDto): AnalyzeResult {
  return {
    text: dto.text,
    score: clampScore(dto.score),
    label: normalizeLabel(dto.label),
    pinyin: dto.pinyin,
    createdAt: dto.created_at,
  };
}

export function mapHistoryItem(dto: HistoryItemDto): HistoryItem {
  return {
    id: dto.id,
    text: dto.text,
    score: clampScore(dto.score),
    label: normalizeLabel(dto.label),
    createdAt: dto.created_at,
  };
}

export function mapHistoryResponse(dtos: HistoryItemDto[]): HistoryItem[] {
  return Array.isArray(dtos) ? dtos.map(mapHistoryItem) : [];
}
