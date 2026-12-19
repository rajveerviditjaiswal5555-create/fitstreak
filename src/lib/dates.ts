import { addDays, format, isValid, parseISO } from "date-fns";

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function todayKey(now = new Date()): string {
  return toDateKey(now);
}

export function dateFromKey(key: string): Date {
  return parseISO(key);
}

export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const parsed = dateFromKey(key);
  return isValid(parsed) && toDateKey(parsed) === key;
}

export function lastSevenDateKeys(now = new Date()): string[] {
  return Array.from({ length: 7 }, (_, index) =>
    toDateKey(addDays(now, index - 6)),
  );
}

export function dateLabel(key: string, pattern = "EEE, MMM d"): string {
  return format(dateFromKey(key), pattern);
}

export function shortDateLabel(key: string): string {
  return format(dateFromKey(key), "MMM d");
}

export function dayKeyOffset(offset: number, now = new Date()): string {
  return toDateKey(addDays(now, offset));
}
