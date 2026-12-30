"use client";

import { useState } from "react";

import { PageHeading } from "@/components/PageHeading";

import { useAnalyze } from "../hooks";
import type { AnalyzeResult } from "../types";
import { HistoryModal } from "./HistoryModal";
import { InputCard } from "./InputCard";
import { ResultCard } from "./ResultCard";

export function TextLabView() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const analyze = useAnalyze();

  const handleSubmit = () => {
    if (!text.trim() || analyze.isPending) return;
    analyze.mutate(text, {
      onSuccess: (data) => setResult(data),
    });
  };

  const errorMessage = analyze.isError
    ? analyze.error instanceof Error
      ? analyze.error.message
      : "分析失败，请稍后重试"
    : null;

  return (
    <>
      <PageHeading
        eyebrow="Tool 01 · 文本分析"
        title="文字实验室"
        subtitle="输入一段中文，看看它的情绪、读音与来处。分析结果会保存在当前浏览器会话中，随时可以回看。"
      />

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1.04fr_0.96fr]">
        <InputCard
          text={text}
          onTextChange={setText}
          onSubmit={handleSubmit}
          isPending={analyze.isPending}
          errorMessage={errorMessage}
        />
        <ResultCard result={result} onOpenHistory={() => setHistoryOpen(true)} />
      </div>

      <HistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  );
}
