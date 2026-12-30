import { FALLBACK_PROFILE } from "./fallback";
import type { Profile } from "./types";

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function textOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

/** 将后端返回逐字段规范化，任何缺失字段都回退到兜底文案，避免局部坏数据导致白屏。 */
export function normalizeProfile(input: unknown): Profile {
  const data = asRecord(input);
  const work = asRecord(data.featuredWork);
  const identity = asRecord(data.identity);

  return {
    heroTitle: textOr(data.heroTitle, FALLBACK_PROFILE.heroTitle),
    heroSubtitle: textOr(data.heroSubtitle, FALLBACK_PROFILE.heroSubtitle),
    featuredWork: {
      kicker: textOr(work.kicker, FALLBACK_PROFILE.featuredWork.kicker),
      title: textOr(work.title, FALLBACK_PROFILE.featuredWork.title),
      copy: textOr(work.copy, FALLBACK_PROFILE.featuredWork.copy),
      linkLabel: textOr(work.linkLabel, FALLBACK_PROFILE.featuredWork.linkLabel),
    },
    identity: {
      motto: textOr(identity.motto, FALLBACK_PROFILE.identity.motto),
      learning: textOr(identity.learning, FALLBACK_PROFILE.identity.learning),
    },
  };
}
