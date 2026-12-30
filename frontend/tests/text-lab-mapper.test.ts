import { describe, expect, it } from "vitest";

import {
  clampScore,
  formatScore,
  isSentimentLabel,
  labelDescription,
  mapAnalyzeResponse,
  mapHistoryResponse,
  normalizeLabel,
  scorePercent,
  sentimentTone,
} from "../features/text-lab/mapper";

describe("text-lab mapper", () => {
  it("maps analyze DTO from snake_case to view model", () => {
    const result = mapAnalyzeResponse({
      text: "今天天气真好",
      score: 0.82,
      label: "偏积极",
      pinyin: "jīn tiān tiān qì zhēn hǎo",
      created_at: "2026-12-30T07:56:23+00:00",
    });
    expect(result).toEqual({
      text: "今天天气真好",
      score: 0.82,
      label: "偏积极",
      pinyin: "jīn tiān tiān qì zhēn hǎo",
      createdAt: "2026-12-30T07:56:23+00:00",
    });
  });

  it("clamps out-of-range and non-finite scores", () => {
    expect(clampScore(1.5)).toBe(1);
    expect(clampScore(-0.2)).toBe(0);
    expect(clampScore(Number.NaN)).toBe(0);
    expect(clampScore(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampScore(0.456)).toBe(0.456);
  });

  it("formats score and percentage", () => {
    expect(formatScore(0.8)).toBe("0.80");
    expect(formatScore(0.826)).toBe("0.83");
    expect(formatScore(2)).toBe("1.00");
    expect(scorePercent(0.826)).toBe(83);
    expect(scorePercent(-1)).toBe(0);
    expect(scorePercent(2)).toBe(100);
  });

  it("normalizes labels and guards unknown values", () => {
    expect(isSentimentLabel("偏积极")).toBe(true);
    expect(isSentimentLabel("开心")).toBe(false);
    expect(normalizeLabel("偏消极")).toBe("偏消极");
    expect(normalizeLabel("unknown")).toBe("中性");
  });

  it("maps tone and description for each label", () => {
    expect(sentimentTone("偏积极")).toBe("positive");
    expect(sentimentTone("偏消极")).toBe("negative");
    expect(sentimentTone("中性")).toBe("neutral");
    expect(labelDescription("偏积极")).toContain("积极");
    expect(labelDescription("偏消极")).toContain("低落");
    expect(labelDescription("中性")).toContain("均衡");
  });

  it("maps history list and tolerates non-array input", () => {
    const items = mapHistoryResponse([
      { id: 2, text: "第二句", score: 0.5, label: "中性", created_at: "2026-12-30T08:00:00+00:00" },
      { id: 1, text: "第一句", score: 1.2, label: "偏积极", created_at: "2026-12-30T07:00:00+00:00" },
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      id: 2,
      text: "第二句",
      score: 0.5,
      label: "中性",
      createdAt: "2026-12-30T08:00:00+00:00",
    });
    expect(items[1].score).toBe(1);
    expect(mapHistoryResponse(null as unknown as [])).toEqual([]);
  });
});
