import { Card } from "@/components/Card";
import { BookIcon, QuoteIcon } from "@/components/icons";

import type { Identity } from "../types";

export function IdentityCards({ identity }: { identity: Identity }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Card className="p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-ink-faint">
          <QuoteIcon className="size-4 text-accent" />
          座右铭
        </div>
        <p className="mt-4 font-serif text-xl leading-relaxed text-ink">「{identity.motto}」</p>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-ink-faint">
          <BookIcon className="size-4 text-moss" />
          正在学习
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{identity.learning}</p>
        <div className="mt-5 flex items-center gap-2 text-xs text-ink-faint">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-moss/60" />
            <span className="relative inline-flex size-2 rounded-full bg-moss" />
          </span>
          持续更新中
        </div>
      </Card>
    </div>
  );
}
