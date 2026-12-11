import { describe, expect, it } from "bun:test";
import { calculateEmiAndSchedule } from "./loanEngine";

describe("Loan Engine Upper Bounds (IP-08)", () => {
  it("accepts valid loan parameters within bounds", () => {
    const res = calculateEmiAndSchedule(100_000, 12, 12, "2026-12");
    expect(res.schedule.length).toBe(12);
  });

  it("rejects principalAmount above 100,000,000", () => {
    expect(() => calculateEmiAndSchedule(100_000_001, 12, 12)).toThrow(
      "Principal amount must be between 1 and 100,000,000",
    );
  });

  it("rejects tenureMonths above 360", () => {
    expect(() => calculateEmiAndSchedule(100_000, 12, 361)).toThrow(
      "Tenure in months must be a positive integer up to 360",
    );
  });

  it("rejects annualInterestRatePercent above 60", () => {
    expect(() => calculateEmiAndSchedule(100_000, 61, 12)).toThrow(
      "Interest rate must be between 0 and 60%",
    );
  });
});
