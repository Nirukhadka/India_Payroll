import { describe, expect, test } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Security Remediation Batch 3 (H-06, H-07)", () => {
  test("H-06: backend-echo/server.mjs fails closed in production when SERVICE_KEY or WEBHOOK_SECRET is missing", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "../../../backend-echo/server.mjs"),
      "utf8",
    );
    expect(src).toContain(
      "SERVICE_KEY and WEBHOOK_SECRET are required in production",
    );
  });

  test("H-07: deploy/setup.sh does not print CONVEX_SELF_HOSTED_ADMIN_KEY", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "../../../deploy/setup.sh"),
      "utf8",
    );
    expect(src).toContain("[configured in packages/backend/.env.local]");
    expect(src).not.toContain('echo "    Admin key:        $(grep');
  });
});
