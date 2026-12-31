import Link from "next/link";

import { Card } from "@/components/Card";
import { PageHeading } from "@/components/PageHeading";
import { ArrowRightIcon, BookIcon, QuoteIcon } from "@/components/icons";

// 首页文案的唯一来源：纯静态渲染，不请求后端接口。
const HOME = {
  eyebrow: "个人主页 · Portfolio",
  title: "把想法，写成可以被验证的文字",
  subtitle:
    "你好，我是林知远，一名专注前端工程与交互体验的开发者。喜欢把复杂的问题拆成清晰、好用的小工具，也喜欢在文字里寻找秩序与温度。",
  work: {
    kicker: "作品 01 · 文本分析",
    title: "文字实验室",
    copy: "输入一段中文，实时得到带声调的拼音、情感倾向与历史记录。一个关于语言与情绪的小实验，也是这个站点工程链路的起点。",
    linkLabel: "进入文字实验室",
  },
  motto: "慢慢来，比较快。把每一件小事做扎实。",
  learning: "正在学习：Rust 与 WebAssembly，以及如何写出更耐心的界面。",
} as const;

export default function HomePage() {
  return (
    <>
      <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <PageHeading eyebrow={HOME.eyebrow} title={HOME.title} subtitle={HOME.subtitle} />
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

        <Link
          href="/text-lab"
          className="group relative mt-5 block overflow-hidden rounded-3xl border border-line bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent/35 hover:shadow-card-hover sm:p-8"
        >
          <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <p className="text-xs font-medium tracking-[0.22em] text-accent">{HOME.work.kicker}</p>
              <h3 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {HOME.work.title}
              </h3>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">{HOME.work.copy}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent">
                {HOME.work.linkLabel}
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
      </section>

      <section className="mt-6" aria-label="个人信息">
        <div className="grid gap-5 sm:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-ink-faint">
              <QuoteIcon className="size-4 text-accent" />
              座右铭
            </div>
            <p className="mt-4 font-serif text-xl leading-relaxed text-ink">「{HOME.motto}」</p>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-ink-faint">
              <BookIcon className="size-4 text-moss" />
              正在学习
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{HOME.learning}</p>
            <div className="mt-5 flex items-center gap-2 text-xs text-ink-faint">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-moss/60" />
                <span className="relative inline-flex size-2 rounded-full bg-moss" />
              </span>
              持续更新中
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
