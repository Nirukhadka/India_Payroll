import { describe, expect, test } from "bun:test";
import { classifyOtpSendError } from "./otp-error";

describe("classifyOtpSendError", () => {
  test("maps null .redirect TypeError to rate-limit message", () => {
    const err = new TypeError("Cannot read properties of null (reading 'redirect')");
    expect(classifyOtpSendError(err)).toContain("hourly attempt limit");
  });

  test("maps provider errors to safe unavailable message", () => {
    const err = new Error("Ollastack Mail delivery failed (HTTP 502)");
    expect(classifyOtpSendError(err)).toContain("Email delivery service is temporarily unavailable");
  });

  test("maps network errors to safe network message", () => {
    const err = new Error("Failed to fetch");
    expect(classifyOtpSendError(err)).toContain("Network error");
  });
});
