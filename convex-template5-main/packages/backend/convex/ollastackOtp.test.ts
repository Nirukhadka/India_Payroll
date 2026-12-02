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
