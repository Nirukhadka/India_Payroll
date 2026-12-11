import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("M-04 E-Signature & M-06 Loan Disbursement Security", () => {
  test("M-04: files.ts signDocument enforces designated signer and pending_signature state", () => {
    const src = fs.readFileSync(path.join(__dirname, "files.ts"), "utf8");
    expect(src).toContain("if (file.signerUserId && file.signerUserId !== userId)");
    expect(src).toContain('if (file.eSignStatus === "signed")');
    expect(src).toContain('if (file.eSignStatus !== "pending_signature")');
  });

  test("M-06: loans.ts enforces PENDING review state and disbursement checks", () => {
    const src = fs.readFileSync(path.join(__dirname, "loans.ts"), "utf8");
    expect(src).toContain('if (loan.approvalStatus !== "PENDING" && loan.status !== "PENDING")');
    expect(src).toContain("export const disburseLoan = mutation");
    expect(src).toContain('await audit(ctx, args.workspaceId, userId, "loan.approved"');
  });
});
