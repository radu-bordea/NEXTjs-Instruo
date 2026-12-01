// lib/templates/ssm-training.test.ts
import { describe, it, expect } from "vitest";
import { calculateNextDueDate } from "./ssm-training";

// Helpers: build a UTC date from "YYYY-MM-DD", and read it back the same way
const d = (value: string) => new Date(`${value}T00:00:00.000Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

describe("calculateNextDueDate", () => {
  it("adds 6 months by default", () => {
    expect(iso(calculateNextDueDate(d("2026-01-15")))).toBe("2026-07-15");
  });

  it("crosses into the next year", () => {
    expect(iso(calculateNextDueDate(d("2026-09-10")))).toBe("2027-03-10");
  });

  it("uses a custom interval", () => {
    expect(iso(calculateNextDueDate(d("2026-03-01"), 12))).toBe("2027-03-01");
  });

  it("keeps end-of-month dates in the right month", () => {
    // 31 August + 6 months → there is no 31 February, so: last day of February
    expect(iso(calculateNextDueDate(d("2026-08-31")))).toBe("2027-02-28");
  });

  it("handles leap years", () => {
    expect(iso(calculateNextDueDate(d("2027-08-31")))).toBe("2028-02-29");
  });

  it("does not change the original date", () => {
    const original = d("2026-01-15");
    calculateNextDueDate(original);
    expect(iso(original)).toBe("2026-01-15");
  });
});