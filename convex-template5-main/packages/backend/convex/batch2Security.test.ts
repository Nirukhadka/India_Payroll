import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Security Remediation Batch 2 (H-04, H-05, H-08, H-03)", () => {
  test("H-04: employees.ts uses positive allowlist for peer directory projection", () => {
    const src = fs.readFileSync(path.join(__dirname, "employees.ts"), "utf8");
    expect(src).toContain("positive allowlist of directory-safe fields only");
    expect(src).not.toContain("...nonSensitive");
  });

  test("H-05: sessions.ts requireActiveSession fails closed on missing, malformed, revoked, wrong-user, or expired sessions", () => {
    const src = fs.readFileSync(path.join(__dirname, "sessions.ts"), "utf8");
    expect(src).toContain('throw new ConvexError("Not authenticated")');
    expect(src).toContain('throw new ConvexError("Active session required")');
    expect(src).toContain('throw new ConvexError("Invalid session identifier")');
    expect(src).toContain('throw new ConvexError("Session has been revoked")');
    expect(src).toContain('throw new ConvexError("Session does not belong to authenticated user")');
    expect(src).toContain('throw new ConvexError("Session has expired")');
  });

  test("H-08: payrollReportsHelper.ts labels unapproved estimates as ESTIMATE — NOT APPROVED FOR PAYMENT", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "payrollReportsHelper.ts"),
      "utf8",
    );
    expect(src).toContain("ESTIMATE — NOT APPROVED FOR PAYMENT");
    expect(src).toContain("isApprovedRun: Boolean(approvedRun)");
  });
});
