"use client";

import { Modal } from "@/components/Modal";
import { AlertIcon, CloseIcon, HistoryIcon, SpinnerIcon } from "@/components/icons";
import { formatLocalDateTime } from "@/lib/time";

import { useHistory } from "../hooks";
import { LABEL_BADGE_CLASS, formatScore } from "../mapper";

const HISTORY_LIMIT = 10;

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
}

export function HistoryModal({ open, onClose }: HistoryModalProps) {
  // 只有弹窗打开时才真正发起历史请求
  const { data, isPending, isError, error, refetch, isFetching } = useHistory(open, HISTORY_LIMIT);
  const items = data ?? [];

  return (
    <Modal open={open} onClose={onClose} labelledBy="history-modal-title">
      <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
        <div>
          <h2
            id="history-modal-title"
            className="flex items-center gap-2 font-serif text-xl font-semibold text-ink"
          >
            <HistoryIcon className="size-5 text-accent" />
            历史记录
          </h2>
          <p className="mt-1 text-xs text-ink-faint">
            最近 {HISTORY_LIMIT} 条 · 仅当前浏览器会话可见
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭历史记录"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition hover:bg-paper-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <div className="min-h-48 overflow-y-auto px-6 py-2">
        {isPending ? (
          <LoadingState />
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "加载失败，请稍后重试"}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="divide-y divide-line/80">
            {items.map((item) => (
              <li key={item.id} className="py-4">
                <p className="line-clamp-2 break-words text-sm leading-relaxed text-ink">
                  {item.text}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      LABEL_BADGE_CLASS[item.label]
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums">分数 {formatScore(item.score)}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={item.createdAt}>{formatLocalDateTime(item.createdAt)}</time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4 py-4" aria-label="正在加载历史记录" role="status">
      {[0, 1, 2].map((key) => (
        <div key={key} className="animate-pulse space-y-2.5">
          <div className="h-3.5 w-4/5 rounded-full bg-paper-deep" />
          <div className="h-3 w-2/5 rounded-full bg-paper-deep/80" />
        </div>
      ))}
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
  isRetrying,
}: {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center" role="alert">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <AlertIcon className="size-5" />
      </span>
      <p className="mt-4 font-serif text-base font-semibold text-ink">历史记录加载失败</p>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-faint">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-ink-soft transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isRetrying ? <SpinnerIcon className="size-3.5 animate-spin" /> : null}
        重新加载
      </button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-line bg-paper/60 text-ink-faint">
        <HistoryIcon className="size-5" />
      </span>
      <p className="mt-4 font-serif text-base font-semibold text-ink">还没有历史记录</p>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-faint">
        写下第一段文字并完成分析后，它会出现在这里。
      </p>
    </div>
  );
}
