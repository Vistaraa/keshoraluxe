/** Appointment calendar rules. Pure functions — dates are "YYYY-MM-DD" in India time. */

const DAY = 24 * 60 * 60 * 1000;

/** Today's date in India as YYYY-MM-DD. */
export function istToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(ymd: string, days: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  return new Date(d.getTime() + days * DAY).toISOString().slice(0, 10);
}

export function weekday(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`).getUTCDay();
}

export function parseClosed(closedWeekdays: string) {
  return closedWeekdays
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "") // "" must not become 0 (Sunday)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
}

export function parseSlots(slots: string) {
  return slots
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s))
    .sort();
}

export const BOOKING_DAYS_AHEAD = 60;

/** Can an appointment be booked on this date? From tomorrow up to 60 days ahead, not on closed weekdays. */
export function isBookableDate(ymd: string, closedWeekdays: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd) || Number.isNaN(Date.parse(`${ymd}T00:00:00Z`))) return false;
  const today = istToday(now);
  if (ymd <= today || ymd > addDays(today, BOOKING_DAYS_AHEAD)) return false;
  return !parseClosed(closedWeekdays).includes(weekday(ymd));
}

/** Slots still free on a date, given the ones already booked for that mode. */
export function freeSlots(slots: string, booked: string[]) {
  return parseSlots(slots).filter((s) => !booked.includes(s));
}

/** The next N bookable dates, for the date picker. */
export function upcomingDates(closedWeekdays: string, count = 21, now = new Date()) {
  const out: string[] = [];
  let d = addDays(istToday(now), 1);
  while (out.length < count && d <= addDays(istToday(now), BOOKING_DAYS_AHEAD)) {
    if (isBookableDate(d, closedWeekdays, now)) out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

/** Stored as midnight India time for that day. */
export const dateToDb = (ymd: string) => new Date(`${ymd}T00:00:00+05:30`);
export const dbToDate = (d: Date) => istToday(d);
