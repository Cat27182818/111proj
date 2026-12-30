"use client";

import type { FormEvent, KeyboardEvent } from "react";

import { Card } from "@/components/Card";
import { AlertIcon, SparkIcon, SpinnerIcon } from "@/components/icons";

export const MAX_TEXT_LENGTH = 5000;

interface InputCardProps {
  text: string;
  onTextChange: (value: string) => void;
  onSubmit: () => void;
  isPending: boolean;
  errorMessage: string | null;
}

export function InputCard({ text, onTextChange, onSubmit, isPending, errorMessage }: InputCardProps) {
  const canSubmit = text.trim().length > 0 && !isPending;
  const nearLimit = text.length >= MAX_TEXT_LENGTH - 500;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSubmit) onSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canSubmit) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="lab-text" className="flex items-center gap-2 text-sm font-medium text-ink">
            <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-paper">
              01
            </span>
            输入文本
          </label>
          <span className="text-xs text-ink-faint">中文文本分析</span>
        </div>

        <textarea
          id="lab-text"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_TEXT_LENGTH}
          rows={8}
          placeholder="写下一段此刻的想法，比如：今天傍晚的风很温柔，路边的桂花开了。"
          aria-describedby="lab-text-hint"
          className="mt-4 min-h-56 w-full resize-y rounded-2xl border border-line bg-paper/60 px-4 py-3.5 text-base leading-relaxed text-ink placeholder:text-ink-faint/70 transition focus:border-accent focus:bg-card focus:outline-none focus:ring-4 focus:ring-accent/10"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span id="lab-text-hint" className="text-ink-faint">
            最多 5000 字 · Ctrl / ⌘ + Enter 快速分析
          </span>
          <span
            className={`font-mono tabular-nums ${
              nearLimit ? "font-semibold text-accent" : "text-ink-faint"
            }`}
            aria-live="polite"
          >
            {text.length} / {MAX_TEXT_LENGTH}
          </span>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-sm leading-relaxed text-accent"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="hidden text-xs leading-relaxed text-ink-faint sm:block">
            分析结果会同时保存在当前浏览器的历史记录里。
          </p>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:bg-ink/30 disabled:hover:bg-ink/30 sm:w-auto"
          >
            {isPending ? (
              <>
                <SpinnerIcon className="size-4 animate-spin" />
                分析中…
              </>
            ) : (
              <>
                <SparkIcon className="size-4" />
                开始分析
              </>
            )}
          </button>
        </div>
      </form>
    </Card>
  );
}
