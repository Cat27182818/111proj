"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "个人主页" },
  { href: "/text-lab", label: "文字实验室" },
] as const;

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:h-18 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="文字实验室 首页">
          <span className="flex size-9 items-center justify-center rounded-xl bg-accent font-serif text-lg font-semibold text-paper shadow-[0_8px_18px_-10px_rgba(181,67,42,0.9)] transition-transform duration-300 group-hover:-rotate-3">
            文
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-base font-semibold tracking-wide text-ink">文字实验室</span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.28em] text-ink-faint sm:block">
              Text Lab
            </span>
          </span>
        </Link>

        <nav
          aria-label="主导航"
          className="flex items-center gap-1 rounded-full border border-line/80 bg-card/70 p-1"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors sm:px-4 ${
                  active
                    ? "bg-ink font-medium text-paper shadow-sm"
                    : "text-ink-soft hover:bg-paper-deep hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
