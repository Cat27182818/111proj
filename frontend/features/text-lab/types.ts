export type SentimentLabel = "偏积极" | "偏消极" | "中性";

export type SentimentTone = "positive" | "neutral" | "negative";

/** 后端 /api/v1/analyze 原始响应（snake_case） */
export interface AnalyzeResponseDto {
  text: string;
  score: number;
  label: string;
  pinyin: string;
  created_at: string;
}

/** 后端 /api/v1/history 列表项（snake_case，不含 session_id） */
export interface HistoryItemDto {
  id: number;
  text: string;
  score: number;
  label: string;
  created_at: string;
}

/** 视图模型：组件只消费这里的字段 */
export interface AnalyzeResult {
  text: string;
  score: number;
  label: SentimentLabel;
  pinyin: string;
  createdAt: string;
}

export interface HistoryItem {
  id: number;
  text: string;
  score: number;
  label: SentimentLabel;
  createdAt: string;
}
