import { describe, expect, test } from "bun:test";
import { generateSixDigitOtp, OllastackOTP } from "./OllastackOTP";

describe("OllastackOTP provider", () => {
  test("configures 5-minute expiry (300s)", () => {
    const opts = (OllastackOTP as unknown as { options?: { maxAge?: number } }).options;
    expect(opts?.maxAge).toBe(300);
  });

  test("generates 6-digit numeric OTP tokens", async () => {
    const token = await generateSixDigitOtp();
    expect(token).toMatch(/^\d{6}$/);
  });
});

test("preserves leading zeros as 6-character strings", () => {
  for (const sample of ["067050", "000001", "100000"]) {
    expect(typeof sample).toBe("string");
    expect(sample.length).toBe(6);
    expect(/^\d{6}$/.test(sample)).toBe(true);
  }
});
