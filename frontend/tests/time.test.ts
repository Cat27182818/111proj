import { describe, expect, it } from "vitest";

import { formatLocalDateTime } from "../lib/time";

describe("formatLocalDateTime", () => {
  it("converts UTC to the requested time zone", () => {
    expect(formatLocalDateTime("2026-01-01T00:00:00Z", "Asia/Shanghai")).toBe("2026/01/01 08:00");
    expect(formatLocalDateTime("2026-01-01T00:00:00Z", "UTC")).toBe("2026/01/01 00:00");
  });

  it("handles timezone offsets and midnight with h23 cycle", () => {
    expect(formatLocalDateTime("2026-12-30T15:56:23+08:00", "Asia/Shanghai")).toBe("2026/12/30 15:56");
    expect(formatLocalDateTime("2026-12-30T16:05:00Z", "UTC")).toBe("2026/12/30 16:05");
  });

  it("returns a placeholder for invalid input", () => {
    expect(formatLocalDateTime("not-a-date")).toBe("时间未知");
    expect(formatLocalDateTime("")).toBe("时间未知");
  });

  it("formats without an explicit time zone", () => {
    const output = formatLocalDateTime("2026-12-30T07:56:23+00:00");
    expect(output).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/);
  });
});
