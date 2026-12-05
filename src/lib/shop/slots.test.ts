import { describe, expect, it } from "vitest";
import { addDays, freeSlots, isBookableDate, istToday, parseSlots, upcomingDates, weekday } from "./slots";

// Wed 7 Oct 2026, 11 pm in India (still the 7th there, already 17:30 UTC)
const now = new Date("2026-10-07T17:30:00Z");

describe("appointment slots", () => {
  it("uses India's date", () => {
    expect(istToday(now)).toBe("2026-10-07");
    expect(istToday(new Date("2026-10-07T19:00:00Z"))).toBe("2026-10-08"); // after midnight IST
  });

  it("knows weekdays", () => {
    expect(weekday("2026-10-11")).toBe(0); // Sunday
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
  });

  it("allows tomorrow up to 60 days, never today or the past", () => {
    expect(isBookableDate("2026-10-07", "0", now)).toBe(false);
    expect(isBookableDate("2026-10-08", "0", now)).toBe(true);
    expect(isBookableDate("2026-12-06", "", now)).toBe(true); // day 60
    expect(isBookableDate("2026-12-07", "", now)).toBe(false); // day 61
    expect(isBookableDate("2026-13-01", "", now)).toBe(false);
    expect(isBookableDate("not-a-date", "", now)).toBe(false);
  });

  it("skips closed weekdays", () => {
    expect(isBookableDate("2026-10-11", "0", now)).toBe(false); // Sunday closed
    expect(isBookableDate("2026-10-11", "1", now)).toBe(true);
    expect(isBookableDate("2026-10-11", "", now)).toBe(true); // nothing closed
    expect(upcomingDates("0", 7, now)).not.toContain("2026-10-11");
    expect(upcomingDates("0", 7, now)).toHaveLength(7);
  });

  it("removes booked slots and sorts the rest", () => {
    expect(parseSlots("17:00, 11:00,bad,12:30")).toEqual(["11:00", "12:30", "17:00"]);
    expect(freeSlots("11:00,12:30,14:00", ["12:30"])).toEqual(["11:00", "14:00"]);
  });
});
