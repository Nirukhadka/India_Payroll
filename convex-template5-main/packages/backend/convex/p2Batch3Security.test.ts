import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { constantTimeEqual, isWebhookTimestampValid } from "./webhookSecurity";

const modules: Record<string, () => Promise<unknown>> = {
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./notifications.ts": () => import("./notifications"),
  "./counters.ts": () => import("./counters"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("P2 Batch 3: Webhook Security & Session Revocation (POT-001, SEC-012)", () => {
  it("POT-001: constantTimeEqual compares secrets in constant time without short-circuiting", () => {
    expect(constantTimeEqual("super-secret-123", "super-secret-123")).toBe(true);
    expect(constantTimeEqual("super-secret-123", "super-secret-124")).toBe(false);
    expect(constantTimeEqual("short", "much-longer-secret")).toBe(false);
    expect(constantTimeEqual("", "")).toBe(true);
  });

  it("POT-001: isWebhookTimestampValid enforces mandatory ±300s replay window", () => {
    const now = 1_700_000_000_000;
    expect(isWebhookTimestampValid(String(now), now)).toBe(true);
    expect(isWebhookTimestampValid(String(now - 299_000), now)).toBe(true);
    expect(isWebhookTimestampValid(String(now + 299_000), now)).toBe(true);

    // Missing, malformed, expired, or future timestamps are all rejected
    expect(isWebhookTimestampValid(String(now - 301_000), now)).toBe(false);
    expect(isWebhookTimestampValid(String(now + 301_000), now)).toBe(false);
    expect(isWebhookTimestampValid("not-a-number", now)).toBe(false);
    expect(isWebhookTimestampValid(null, now)).toBe(false);
  });

  it("SEC-012: revoked sessions are immediately rejected on protected operations", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { userId, sessionId, wsId } = await t.run(async (ctx) => {
      const u = await ctx.db.insert("users", { name: "Admin", email: "admin@sec012.test" });
      const w = await ctx.db.insert("workspaces", { name: "Sec012 Org", ownerId: u, createdAt: now });
      await ctx.db.insert("members", { workspaceId: w, userId: u, role: "admin", status: "active", createdAt: now });
      const s = await ctx.db.insert("authSessions", {
        userId: u,
        expirationTime: now + 3_600_000,
      });
      return { userId: u, sessionId: s, wsId: w };
    });

    const asActiveSession = t.withIdentity({ subject: `${userId}|${sessionId}` });

    // Active session succeeds
    const res = await asActiveSession.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, {
      workspaceId: wsId,
      enabled: true,
    });
    expect(res.success).toBe(true);

    // Revoke the session
    await asActiveSession.mutation(api.sessions.revokeSession, { sessionId });

    // Revoked session is immediately rejected even before JWT expiry
    await expect(
      asActiveSession.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, {
        workspaceId: wsId,
        enabled: false,
      }),
    ).rejects.toThrow(/Session has been revoked/);
  });
});
