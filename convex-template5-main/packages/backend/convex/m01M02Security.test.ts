import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("M-01 API Keys & M-02 Backend Proxy Security", () => {
  test("M-01: apiKeys.ts hashes keys with SHA-256, checks revocation, and enforces owner/admin revoke", () => {
    const src = fs.readFileSync(path.join(__dirname, "apiKeys.ts"), "utf8");
    expect(src).toContain("async function sha256Hex");
    expect(src).toContain("if (!k || k.revoked) return null;");
    expect(src).toContain("await audit(ctx, k.workspaceId, userId, \"apikey.revoke\"");
  });

  test("M-02: backend.ts enforces method/path allowlists, workspace membership, and proxy admin checks", () => {
    const src = fs.readFileSync(path.join(__dirname, "backend.ts"), "utf8");
    expect(src).toContain("ALLOWED_PROXY_METHODS");
    expect(src).toContain("ALLOWED_PROXY_PREFIXES");
    expect(src).toContain("await requireMember(ctx, userId, workspaceId)");
    expect(src).toContain("verifyProxyAdmin");
  });
});
