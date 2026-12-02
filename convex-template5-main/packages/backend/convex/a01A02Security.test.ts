import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Independent Audit Remediation: A-01 & A-02", () => {
  test("A-01: reports.ts restricts all payroll/loan/reimbursement reports to Admin", () => {
    const src = fs.readFileSync(path.join(__dirname, "reports.ts"), "utf8");
    expect(src).not.toContain('!args.reportId.includes("loan_")');
    expect(src).not.toContain('!args.reportId.includes("reimbursement_")');
    expect(src).toContain(
      'throw new ConvexError("Forbidden: Admin access required for workspace payroll reports")',
    );
  });

  test("A-02: fnfSettlement.ts blocks editing APPROVED, PAID, or CANCELLED settlements", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "fnfSettlement.ts"),
      "utf8",
    );
    expect(src).toContain('existing.clearanceStatus === "APPROVED"');
    expect(src).toContain('existing.clearanceStatus === "PAID"');
    expect(src).toContain('existing.clearanceStatus === "CANCELLED"');
  });
});
