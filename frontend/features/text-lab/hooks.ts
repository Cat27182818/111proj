"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { analyzeText, fetchHistory } from "./api";

export const historyKeys = {
  all: ["history"] as const,
  list: (limit: number) => ["history", limit] as const,
};

export function useAnalyze() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) => analyzeText(text),
    onSuccess: () => {
      // 分析成功后让历史缓存失效，下次打开弹窗（或弹窗已打开时）拿到最新记录。
      void queryClient.invalidateQueries({ queryKey: historyKeys.all });
    },
  });
}

export function useHistory(open: boolean, limit = 10) {
  return useQuery({
    queryKey: historyKeys.list(limit),
    queryFn: () => fetchHistory(limit),
    enabled: open,
    staleTime: 0,
    retry: 1,
  });
}
