import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs tracking-[0.3em] text-accent">404</p>
      <h1 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl">这一页还没有被写出来</h1>
      <p className="mt-3 text-sm text-ink-soft">你访问的地址不存在，或者已经搬到了别处。</p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-paper transition hover:bg-accent"
      >
        返回个人主页
      </Link>
    </div>
  );
}
