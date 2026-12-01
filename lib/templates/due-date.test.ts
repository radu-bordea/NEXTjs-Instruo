// lib/templates/due-date.test.ts
import { describe, it, expect } from "vitest";
import { calculateNextDueDate } from "./due-date";

const d = (value: string) => new Date(`${value}T00:00:00.000Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

describe("calculateNextDueDate", () => {
  it("adds 6 months", () => {
    expect(iso(calculateNextDueDate(d("2026-01-15"), 6))).toBe("2026-07-15");
  });

  it("crosses into the next year", () => {
    expect(iso(calculateNextDueDate(d("2026-09-10"), 6))).toBe("2027-03-10");
  });

  it("adds 12 months", () => {
    expect(iso(calculateNextDueDate(d("2026-03-01"), 12))).toBe("2027-03-01");
  });

  it("keeps end-of-month dates in the right month", () => {
    expect(iso(calculateNextDueDate(d("2026-08-31"), 6))).toBe("2027-02-28");
  });

  it("handles leap years", () => {
    expect(iso(calculateNextDueDate(d("2027-08-31"), 6))).toBe("2028-02-29");
  });

  it("does not change the original date", () => {
    const original = d("2026-01-15");
    calculateNextDueDate(original, 6);
    expect(iso(original)).toBe("2026-01-15");
  });
});