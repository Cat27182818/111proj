import type { Metadata } from "next";

import { TextLabView } from "@/features/text-lab/components/TextLabView";

export const metadata: Metadata = {
  title: "文字实验室",
  description: "输入一段中文，得到带声调的拼音、情感倾向与历史记录。",
};

export default function TextLabPage() {
  return <TextLabView />;
}
