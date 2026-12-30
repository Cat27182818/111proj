// 时间展示：后端统一存 UTC，这里按浏览器本地时区格式化（测试可显式传入 timeZone）。

export function formatLocalDateTime(iso: string, timeZone?: string, locale = "zh-CN"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "时间未知";

  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return "时间未知";
  }
}
