import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";

import type { FeaturedWork } from "../types";

export function WorkCard({ work }: { work: FeaturedWork }) {
  return (
    <Link
      href="/text-lab"
      className="group relative block overflow-hidden rounded-3xl border border-line bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent/35 hover:shadow-card-hover sm:p-8"
    >
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-xs font-medium tracking-[0.22em] text-accent">{work.kicker}</p>
          <h3 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {work.title}
          </h3>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">{work.copy}</p>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent">
            {work.linkLabel}
            <ArrowRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>

        <div
          className="relative mx-auto hidden size-32 items-center justify-center rounded-full border border-line bg-paper/70 sm:flex md:size-40"
          aria-hidden="true"
        >
          <span className="absolute inset-2 rounded-full border border-dashed border-accent/35 transition-transform duration-700 group-hover:rotate-45" />
          <span className="font-serif text-5xl font-semibold text-ink/85 transition-transform duration-300 group-hover:-rotate-6 sm:text-6xl">
            字
          </span>
          <span className="absolute -right-1 -top-1 flex size-7 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-paper">
            析
          </span>
        </div>
      </div>
    </Link>
  );
}
