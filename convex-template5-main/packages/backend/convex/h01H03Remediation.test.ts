import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Security Remediation Batch 1 (Containment + H-01..H-03)", () => {
  test("H-01: orgs.ts acceptInvite requires verified email and matching recipient", () => {
    const src = fs.readFileSync(path.join(__dirname, "orgs.ts"), "utf8");
    expect(src).toContain("u?.emailVerificationTime");
    expect(src).toContain("Verified email identity is required to accept an invitation");
    expect(src).toContain("inv.email.trim().toLowerCase() !== u.email.trim().toLowerCase()");
  });

  test("H-02: auth.ts does not implicitly grant admin on first workspace", () => {
    const src = fs.readFileSync(path.join(__dirname, "auth.ts"), "utf8");
    expect(src).not.toContain("afterUserCreatedOrUpdated");
    expect(src).not.toContain('ctx.db.query("workspaces").first()');
  });

  test("H-03: files.ts remove enforces membership/admin role before storage deletion", () => {
    const src = fs.readFileSync(path.join(__dirname, "files.ts"), "utf8");
    expect(src).toContain("await requireMember(ctx, userId, f.workspaceId)");
    expect(src).toContain('await requireRole(ctx, userId, f.workspaceId, ["admin"])');
  });
});
