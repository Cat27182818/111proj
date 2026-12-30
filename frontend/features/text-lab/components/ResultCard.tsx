"use client";

import { Card } from "@/components/Card";
import { HistoryIcon, SparkIcon } from "@/components/icons";
import { formatLocalDateTime } from "@/lib/time";

import {
  LABEL_BADGE_CLASS,
  LABEL_DOT_CLASS,
  formatScore,
  labelDescription,
  scorePercent,
} from "../mapper";
import type { AnalyzeResult } from "../types";

interface ResultCardProps {
  result: AnalyzeResult | null;
  onOpenHistory: () => void;
}

export function ResultCard({ result, onOpenHistory }: ResultCardProps) {
  return (
    <Card className="flex flex-col p-6 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
          <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-paper">
            02
          </span>
          分析结果
        </h2>
        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink-soft transition hover:border-accent/40 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
        >
          <HistoryIcon className="size-4" />
          历史记录
        </button>
      </div>

      {result === null ? (
        <EmptyResult />
      ) : (
        <ResultBody key={`${result.createdAt}-${result.text}`} result={result} />
      )}
    </Card>
  );
}

function EmptyResult() {
  return (
    <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-full border border-line bg-paper/70 text-ink-faint">
        <SparkIcon className="size-6" />
      </span>
      <p className="mt-5 font-serif text-lg font-semibold text-ink">等待第一段文字</p>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-faint">
        写下此刻的想法，点击「开始分析」，拼音与情感倾向会出现在这里。
      </p>
    </div>
  );
}

function ResultBody({ result }: { result: AnalyzeResult }) {
  return (
    <div className="mt-6 flex flex-1 flex-col gap-5 motion-safe:animate-fade-up">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-ink-faint">原文</p>
        <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">
          {result.text}
        </p>
      </section>

      <div className="h-px bg-line/80" aria-hidden="true" />

      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-ink-faint">
          拼音 · 带声调
        </p>
        <p className="mt-2 break-words text-[15px] leading-loose tracking-wide text-ink-soft">
          {result.pinyin || "—"}
        </p>
      </section>

      <div className="h-px bg-line/80" aria-hidden="true" />

      <section>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-ink-faint">
              情感倾向
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-serif text-5xl font-semibold leading-none tracking-tight text-ink tabular-nums">
                {formatScore(result.score)}
              </span>
              <span className="text-xs text-ink-faint">/ 1.00</span>
            </div>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              LABEL_BADGE_CLASS[result.label]
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${LABEL_DOT_CLASS[result.label]}`}
              aria-hidden="true"
            />
            {result.label}
          </span>
        </div>

        <div
          className="mt-5"
          role="img"
          aria-label={`情感分数 ${formatScore(result.score)}，满分 1 分`}
        >
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full bg-gradient-to-r from-calm via-gold to-accent transition-[width] duration-700 ease-out"
              style={{ width: `${scorePercent(result.score)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-ink-faint">
            <span>偏消极 · 0.00</span>
            <span>中性</span>
            <span>偏积极 · 1.00</span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          {labelDescription(result.label)}
        </p>
      </section>

      <p className="mt-auto border-t border-dashed border-line pt-4 text-xs text-ink-faint">
        分析于 {formatLocalDateTime(result.createdAt)}（本地时间）
      </p>
    </div>
  );
}
