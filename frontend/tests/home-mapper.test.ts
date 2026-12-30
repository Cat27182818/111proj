import { describe, expect, it } from "vitest";

import { FALLBACK_PROFILE } from "../features/home/fallback";
import { normalizeProfile } from "../features/home/mapper";

describe("home profile mapper", () => {
  it("keeps valid backend fields", () => {
    const profile = normalizeProfile({
      heroTitle: "新的标题",
      heroSubtitle: "新的副标题",
      featuredWork: {
        kicker: "作品 02",
        title: "新作品",
        copy: "新的描述",
        linkLabel: "去看看",
      },
      identity: { motto: "新的座右铭", learning: "新的学习计划" },
    });
    expect(profile.heroTitle).toBe("新的标题");
    expect(profile.featuredWork.linkLabel).toBe("去看看");
    expect(profile.identity.learning).toBe("新的学习计划");
  });

  it("falls back field by field for missing or blank values", () => {
    const profile = normalizeProfile({
      heroTitle: "   ",
      featuredWork: { title: "只给了标题" },
      identity: null,
    });
    expect(profile.heroTitle).toBe(FALLBACK_PROFILE.heroTitle);
    expect(profile.heroSubtitle).toBe(FALLBACK_PROFILE.heroSubtitle);
    expect(profile.featuredWork.title).toBe("只给了标题");
    expect(profile.featuredWork.linkLabel).toBe(FALLBACK_PROFILE.featuredWork.linkLabel);
    expect(profile.identity).toEqual(FALLBACK_PROFILE.identity);
  });

  it("returns the fallback profile for non-object input", () => {
    expect(normalizeProfile(null)).toEqual(FALLBACK_PROFILE);
    expect(normalizeProfile("oops")).toEqual(FALLBACK_PROFILE);
  });
});
