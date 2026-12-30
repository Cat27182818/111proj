import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { Nav } from "@/components/Nav";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "文字实验室 · 个人主页与中文文本分析",
    template: "%s · 文字实验室",
  },
  description: "文字实验室：输入一段中文，得到带声调的拼音、情感倾向与历史记录。",
};

export const viewport: Viewport = {
  themeColor: "#f7f2e8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_12%_0%,rgba(181,67,42,0.10),transparent_38%),radial-gradient(circle_at_88%_100%,rgba(71,98,75,0.10),transparent_42%)]"
        />
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16 sm:px-8">{children}</main>
            <footer className="border-t border-line/80">
              <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-5 py-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <p>© 2026 文字实验室 · 用文字做一点小实验</p>
                <p className="tracking-[0.2em]">TEXT LAB · 观字 · 听音 · 察情</p>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
