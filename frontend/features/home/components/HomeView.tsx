"use client";

import { PageHeading } from "@/components/PageHeading";

import { FALLBACK_PROFILE } from "../fallback";
import { useProfile } from "../hooks";
import { IdentityCards } from "./IdentityCards";
import { WorkCard } from "./WorkCard";

export function HomeView() {
  // 请求失败时 data 为空，继续使用前端兜底文案，不白屏也不弹错。
  const { data } = useProfile();
  const profile = data ?? FALLBACK_PROFILE;

  return (
    <>
      <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <PageHeading
          eyebrow="个人主页 · Portfolio"
          title={profile.heroTitle}
          subtitle={profile.heroSubtitle}
        />
        <aside className="hidden select-none items-end gap-5 pb-2 lg:flex" aria-hidden="true">
          <p className="font-serif text-sm leading-loose tracking-[0.5em] text-ink-faint [writing-mode:vertical-rl]">
            观其字 · 听其音 · 察其情
          </p>
          <span className="mb-1 flex size-14 rotate-[-3deg] items-center justify-center rounded-lg border-2 border-accent/70 font-serif text-xl font-semibold tracking-widest text-accent motion-safe:animate-seal">
            文
          </span>
        </aside>
      </section>

      <section className="mt-14 sm:mt-16" aria-labelledby="works-heading">
        <div className="flex items-center gap-3">
          <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
          <h2 id="works-heading" className="text-sm font-medium tracking-[0.2em] text-ink-soft">
            作品
          </h2>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <span className="font-mono text-xs text-ink-faint">01 / 01</span>
        </div>
        <div className="mt-5">
          <WorkCard work={profile.featuredWork} />
        </div>
      </section>

      <section className="mt-6" aria-label="个人信息">
        <IdentityCards identity={profile.identity} />
      </section>
    </>
  );
}
