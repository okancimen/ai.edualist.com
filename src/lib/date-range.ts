// Calendar days in Dubai, which is UTC+4 all year.

const DAY = 86_400_000;

export type DateRange = { from?: string; to?: string };

function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Reads the range from the page address. Ignores invalid days, and accepts the two the wrong way round. */
export function parseRange(from: unknown, to: unknown): DateRange {
  const range = { from: isDay(from) ? from : undefined, to: isDay(to) ? to : undefined };
  return range.from && range.to && range.from > range.to ? { from: range.to, to: range.from } : range;
}

/** The range as exact times: from the start of the first day up to, not including, the end of the last. */
export function rangeTimes({ from, to }: DateRange): { since?: string; until?: string } {
  const start = (day: string) => new Date(`${day}T00:00:00+04:00`).getTime();
  return {
    since: from && new Date(start(from)).toISOString(),
    until: to && new Date(start(to) + DAY).toISOString(),
  };
}

/** The last so many days, today included. */
export function lastDays(days: number, now: number): Required<DateRange> {
  const day = (time: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(time);
  return { from: day(now - (days - 1) * DAY), to: day(now) };
}
