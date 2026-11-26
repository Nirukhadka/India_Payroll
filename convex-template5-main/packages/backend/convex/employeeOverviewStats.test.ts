import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./dashboard.ts": () => import("./dashboard"),
        "./users.ts": () => import("./users"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

const as = (userId: Id<"users">) => ({
  subject: userId,
  issuer: "https://auth.indiapaypayroll.com",
});

describe("IndiaPay — Employee Overview Live Convex Metrics Suite", () => {
  test("1-7: Real tickets, logins, documents, mobile telemetry, workspace isolation, and empty states", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    const novMid = new Date("2026-11-15T10:00:00Z").getTime();
    const octMid = new Date("2026-10-15T10:00:00Z").getTime();

    const { adminA, memberA, adminB, wsA, wsB, empA } = await t.run(async (ctx: MutationCtx) => {
      const adminA = await ctx.db.insert("users", {
        name: "Admin A",
        email: "admina@test.in",
        emailVerificationTime: now,
      });
      const memberA = await ctx.db.insert("users", {
        name: "Member A",
        email: "membera@test.in",
        emailVerificationTime: now,
      });
      const adminB = await ctx.db.insert("users", {
        name: "Admin B",
        email: "adminb@test.in",
        emailVerificationTime: now,
      });
      const wsA = await ctx.db.insert("workspaces", {
        name: "Workspace A",
        ownerId: adminA,
        createdAt: now,
      });
      const wsB = await ctx.db.insert("workspaces", {
        name: "Workspace B",
        ownerId: adminB,
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: wsA,
        userId: adminA,
        role: "admin",
        status: "active",
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: wsA,
        userId: memberA,
        role: "member",
        status: "active",
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: wsB,
        userId: adminB,
        role: "admin",
        status: "active",
        createdAt: now,
      });

      const empA = await ctx.db.insert("employees", {
        workspaceId: wsA,
        firstName: "Rohan",
        lastName: "Verma",
        email: "rohan@test.in",
        department: "Engineering",
        designation: "SDE",
        joiningDate: "2026-11-05",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      return { adminA, memberA, adminB, wsA, wsB, empA };
    });

    // Empty workspace B -> honest zeros and null comparison %
    const emptyStatsB = await t.withIdentity(as(adminB)).query(api.dashboard.employeeOverviewStats, {
      workspaceId: wsB,
      periodMonth: "2026-11",
    });
    expect(emptyStatsB.helpdesk.total3Months).toBe(0);
    expect(emptyStatsB.helpdesk.pctVsPreviousMonth).toBeNull();
    expect(emptyStatsB.loginStats.total3Months).toBe(0);
    expect(emptyStatsB.lettersStats.total3Months).toBe(0);
    expect(emptyStatsB.mobileAppUsers.totalEligible).toBe(0);

    // Non-admin member cannot query employeeOverviewStats
    await expect(
      t.withIdentity(as(memberA)).query(api.dashboard.employeeOverviewStats, {
        workspaceId: wsA,
        periodMonth: "2026-11",
      })
    ).rejects.toThrow();

    // Seed 1 Oct ticket, 2 Nov tickets (1 open, 1 resolved) in Workspace A
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("helpdeskTickets", {
        workspaceId: wsA,
        employeeId: empA,
        ticketNumber: "TKT-001",
        category: "payroll",
        subject: "Oct Payslip",
        description: "Check",
        priority: "low",
        status: "resolved",
        createdAt: octMid,
        updatedAt: octMid,
      });
      await ctx.db.insert("helpdeskTickets", {
        workspaceId: wsA,
        employeeId: empA,
        ticketNumber: "TKT-002",
        category: "leaves",
        subject: "Nov Leave",
        description: "Check",
        priority: "medium",
        status: "open",
        createdAt: novMid,
        updatedAt: novMid,
      });
      await ctx.db.insert("helpdeskTickets", {
        workspaceId: wsA,
        employeeId: empA,
        ticketNumber: "TKT-003",
        category: "general",
        subject: "Nov ID",
        description: "Done",
        priority: "low",
        status: "resolved",
        createdAt: novMid,
        updatedAt: novMid,
      });

      // Seed 1 Oct login and 1 Nov login in Workspace A
      await ctx.db.insert("loginHistory", {
        workspaceId: wsA,
        userId: memberA,
        userEmail: "membera@test.in",
        eventType: "login_success",
        ipAddress: "127.0.0.1",
        timestamp: octMid,
      });
      await ctx.db.insert("loginHistory", {
        workspaceId: wsA,
        userId: memberA,
        userEmail: "membera@test.in",
        eventType: "login_success",
        ipAddress: "127.0.0.1",
        timestamp: novMid,
      });
      // Duplicate login on same day -> deduplicated
      await ctx.db.insert("loginHistory", {
        workspaceId: wsA,
        userId: memberA,
        userEmail: "membera@test.in",
        eventType: "login_success",
        ipAddress: "127.0.0.1",
        timestamp: novMid + 5000,
      });

      // Seed 1 document/letter in Nov in Workspace A
      const fakeStorage = await ctx.storage.store(new Blob(["Offer Letter"]));
      await ctx.db.insert("files", {
        workspaceId: wsA,
        userId: adminA,
        name: "Offer_Letter_Rohan.pdf",
        storageId: fakeStorage,
        size: 1024,
        contentType: "application/pdf",
        category: "documents",
        createdAt: novMid,
      });
    });

    const statsA = await t.withIdentity(as(adminA)).query(api.dashboard.employeeOverviewStats, {
      workspaceId: wsA,
      periodMonth: "2026-11",
    });

    // Headcount: 0 in Sep, 0 in Oct, 1 in Nov
    expect(statsA.headcountSeries.map((h: any) => h.count)).toEqual([0, 0, 1]);
    // Helpdesk: 3 total in 3m, 2 raised in Nov, 1 solved in Nov, +100% vs Oct (1 -> 2)
    expect(statsA.helpdesk.total3Months).toBe(3);
    expect(statsA.helpdesk.ticketsRaised).toBe(2);
    expect(statsA.helpdesk.ticketsSolved).toBe(1);
    expect(statsA.helpdesk.pctVsPreviousMonth).toBe(100);
    // Logins: 2 unique day logins (1 Oct, 1 Nov -> 0% change)
    expect(statsA.loginStats.total3Months).toBe(2);
    expect(statsA.loginStats.currentMonthLogins).toBe(1);
    expect(statsA.loginStats.previousMonthLogins).toBe(1);
    expect(statsA.loginStats.pctVsPreviousMonth).toBe(0);
    // Letters: 1 in Nov, 0 in Oct -> pctVsPreviousMonth null (no misleading % from 0)
    expect(statsA.lettersStats.total3Months).toBe(1);
    expect(statsA.lettersStats.pctVsPreviousMonth).toBeNull();
    // Mobile app: 0 out of 1 eligible, hasTelemetry: false
    expect(statsA.mobileAppUsers).toEqual({
      activeUsers: 0,
      totalEligible: 1,
      hasTelemetry: false,
      pctVsPreviousMonth: null,
    });
    // New joiners: Rohan Verma included
    expect(statsA.lifecycleFeeds.newJoiners.length).toBe(1);
    expect(statsA.lifecycleFeeds.newJoiners[0]?.name).toBe("Rohan Verma");

    // Workspace B remains strictly isolated (0s)
    const statsBAfter = await t.withIdentity(as(adminB)).query(api.dashboard.employeeOverviewStats, {
      workspaceId: wsB,
      periodMonth: "2026-11",
    });
    expect(statsBAfter.helpdesk.total3Months).toBe(0);
    expect(statsBAfter.loginStats.total3Months).toBe(0);
    expect(statsBAfter.lettersStats.total3Months).toBe(0);
  });
});
