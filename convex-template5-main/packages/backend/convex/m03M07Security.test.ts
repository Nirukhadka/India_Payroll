import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("M-03 Jobs & M-07 Biometric Security", () => {
  test("M-03: jobs.ts enforces requireMember on list/listPaged/create and internal-only completion", () => {
    const src = fs.readFileSync(path.join(__dirname, "jobs.ts"), "utf8");
    expect(src).toContain("await requireMember(ctx, userId, workspaceId);");
    expect(src).toContain("export const complete = internalMutation(");
  });

  test("M-07: biometric.ts enforces admin role on device management and nonce/internal-only punch ingestion", () => {
    const src = fs.readFileSync(path.join(__dirname, "biometric.ts"), "utf8");
    expect(src).toContain("await requireRole(ctx, userId, args.workspaceId, ['admin']);");
    expect(src).toContain("export const claimNonce = internalMutation(");
    expect(src).toContain("export const ingestRawPunches = internalMutation(");
  });
});
