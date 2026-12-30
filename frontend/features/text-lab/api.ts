import { apiFetch } from "@/lib/api";

import { mapAnalyzeResponse, mapHistoryResponse } from "./mapper";
import type { AnalyzeResponseDto, AnalyzeResult, HistoryItem, HistoryItemDto } from "./types";

export async function analyzeText(text: string): Promise<AnalyzeResult> {
  const dto = await apiFetch<AnalyzeResponseDto>("/api/v1/analyze", {
    method: "POST",
    body: { text },
    timeoutMs: 20_000,
  });
  return mapAnalyzeResponse(dto);
}

export async function fetchHistory(limit = 10): Promise<HistoryItem[]> {
  const dtos = await apiFetch<HistoryItemDto[]>("/api/v1/history", {
    query: { limit },
  });
  return mapHistoryResponse(dtos);
}
