import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./users.ts": () => import("./users"),
        "./orgs.ts": () => import("./orgs"),
        "./accountSettings.ts": () => import("./accountSettings"),
        "./reports.ts": () => import("./reports"),
        "./payrollReportsHelper.ts": () => import("./payrollReportsHelper"),
        "./payrollGovernance.ts": () => import("./payrollGovernance"),
        "./offboarding.ts": () => import("./offboarding"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

describe("QA-001: Real Backend Auth & Multi-Tenant Verification (No Placeholders)", () => {
  it("authenticates real users, enforces workspace boundaries, and verifies active workspace resolution", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { userA, userB, wsA, wsB } = await t.run(async (ctx) => {
      const uA = await ctx.db.insert("users", {
        name: "Alice Real",
        email: "alice@realaudit.org",
        emailVerificationTime: now,
      });
      const uB = await ctx.db.insert("users", {
        name: "Bob Real",
        email: "bob@realaudit.org",
        emailVerificationTime: now,
      });

      const wA = await ctx.db.insert("workspaces", {
        name: "Audit Org A",
        ownerId: uA,
        createdAt: now,
      });
      const wB = await ctx.db.insert("workspaces", {
        name: "Audit Org B",
        ownerId: uB,
        createdAt: now,
      });

      await ctx.db.insert("members", {
        workspaceId: wA,
        userId: uA,
        role: "admin",
        status: "active",
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: wB,
        userId: uB,
        role: "admin",
        status: "active",
        createdAt: now,
      });

      return { userA: uA, userB: uB, wsA: wA, wsB: wB };
    });

    const asAlice = t.withIdentity({ subject: userA });
    const asBob = t.withIdentity({ subject: userB });

    // 1. Real active workspace resolution
    const aliceActive = await asAlice.query(api.orgs.resolveActiveWorkspace, {});
    expect(aliceActive?.hasWorkspace).toBe(true);
    expect(aliceActive?.activeWorkspace?._id).toEqual(wsA);
    expect(aliceActive?.role).toBe("admin");

    // 2. Real cross-tenant boundary check
    await expect(
      asBob.query(api.orgs.members, { workspaceId: wsA }),
    ).rejects.toThrow();

    const aliceMembers = await asAlice.query(api.orgs.members, { workspaceId: wsA });
    expect(aliceMembers.length).toBe(1);
    expect(aliceMembers[0].name).toBe("Alice Real");
  });
});
