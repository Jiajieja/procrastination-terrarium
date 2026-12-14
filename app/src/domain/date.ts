import type { CalendarDate } from "./model";

export const INITIAL_DATE = "2026-12-01" satisfies CalendarDate;
const DAY_MS = 86_400_000;

export function isCalendarDate(value: unknown): value is CalendarDate {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** UTC is used as a Gregorian day index, never as an application clock. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  if (!isCalendarDate(from) || !isCalendarDate(to)) throw new RangeError("Invalid calendar date");
  return (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY_MS;
}

function shiftDay(date: CalendarDate, days: -1 | 1): CalendarDate | null {
  if (!isCalendarDate(date)) return null;
  const next = new Date(Date.parse(date + "T00:00:00Z") + days * DAY_MS).toISOString().slice(0, 10);
  return isCalendarDate(next) ? next : null;
}

export const nextDay = (date: CalendarDate) => shiftDay(date, 1);
export const previousDay = (date: CalendarDate) => shiftDay(date, -1);

export function inclusiveDays(from: CalendarDate, to: CalendarDate): number {
  return Math.max(0, daysBetween(from, to) + 1);
}
