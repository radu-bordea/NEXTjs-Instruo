// lib/dates.test.ts
import { describe, it, expect } from "vitest";
import { getExpiryStatus, toInputDate } from "./dates";

const d = (value: string) => new Date(`${value}T00:00:00.000Z`);
const today = d("2026-12-01"); // fixed "today", so tests give the same result every day

describe("getExpiryStatus", () => {
  it("returns none when there is no date", () => {
    expect(getExpiryStatus(null, today)).toBe("none");
  });

  it("returns expired for a past date", () => {
    expect(getExpiryStatus(d("2026-11-30"), today)).toBe("expired");
  });

  it("returns soon for today and up to 30 days ahead", () => {
    expect(getExpiryStatus(d("2026-12-01"), today)).toBe("soon");
    expect(getExpiryStatus(d("2026-12-31"), today)).toBe("soon");
  });

  it("returns ok after 30 days", () => {
    expect(getExpiryStatus(d("2027-01-01"), today)).toBe("ok");
  });
});

describe("toInputDate", () => {
  it("formats a date for <input type='date'>", () => {
    expect(toInputDate(d("2026-12-01"))).toBe("2026-12-01");
  });

  it("returns an empty string for no date", () => {
    expect(toInputDate(null)).toBe("");
  });
});