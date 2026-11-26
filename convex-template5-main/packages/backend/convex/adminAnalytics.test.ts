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
        "./employees.ts": () => import("./employees"),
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

async function seedAnalyticsWorkspace(t: any) {
  const now = Date.now();
  return t.run(async (ctx: MutationCtx) => {
    const adminUser = await ctx.db.insert("users", {
      name: "HR Admin",
      email: "hradmin@indiapay.com",
      emailVerificationTime: now,
    });
    const regularMember = await ctx.db.insert("users", {
      name: "Regular Employee",
      email: "emp@indiapay.com",
      emailVerificationTime: now,
    });

    const ws1 = await ctx.db.insert("workspaces", {
      name: "IndiaPay Tech Corp",
      ownerId: adminUser,
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: adminUser,
      role: "admin",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: regularMember,
      role: "member",
      createdAt: now,
    });

    // Seed Employees with different tenures, locations, and departments
    const emp1 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Aarav",
      lastName: "Sharma",
      email: "aarav@indiapay.com",
      department: "Engineering",
      designation: "Principal Architect",
      status: "active",
      joiningDate: "2021-01-15", // ~5+ years tenure
      createdAt: now,
      updatedAt: now,
    });

    const emp2 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Diya",
      lastName: "Patel",
      email: "diya@indiapay.com",
      department: "Human Resources",
      designation: "HR Manager",
      status: "active",
      joiningDate: "2024-02-01", // ~2 years tenure (1-3 yrs)
      createdAt: now,
      updatedAt: now,
    });

    const emp3 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Rohan",
      lastName: "Verma",
      email: "rohan@indiapay.com",
      department: "Engineering",
      designation: "Software Engineer",
      status: "active",
      joiningDate: "2026-06-10", // <1 year tenure
      createdAt: now,
      updatedAt: now,
    });

    const emp4 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Neha",
      lastName: "Iyer",
      email: "neha@indiapay.com",
      department: "Finance",
      designation: "Senior Accountant",
      status: "inactive",
      isRemoved: true,
      removedAt: now - 30 * 24 * 60 * 60 * 1000,
      joiningDate: "2023-01-01",
      createdAt: now,
      updatedAt: now,
    });

    return { adminUser, regularMember, ws1, emp1, emp2, emp3, emp4 };
  });
}

describe("Admin Dashboard Analytics Backend Verification", () => {
  test("1. Enforces workspace admin RBAC on adminAnalytics", async () => {
    const t = convexTest(schema, modules);
    const { regularMember, ws1 } = await seedAnalyticsWorkspace(t);

    await expect(
      t.withIdentity(as(regularMember)).query(api.dashboard.adminAnalytics, {
        workspaceId: ws1,
        monthsCount: 6,
      }),
    ).rejects.toThrow(/Forbidden/);
  });

  test("2. Accurately calculates tenure, departments, and employee counts", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws1 } = await seedAnalyticsWorkspace(t);

    const analytics = await t
      .withIdentity(as(adminUser))
      .query(api.dashboard.adminAnalytics, {
        workspaceId: ws1,
        monthsCount: 6,
      });

    expect(analytics).toBeDefined();
    // 3 active employees (Aarav, Diya, Rohan), 1 inactive (Neha)
    expect(analytics.headcount.active).toBe(3);
    expect(analytics.headcount.total).toBe(4);

    // Status distribution: 3 active, 1 separated
    const activeStat = analytics.statusDistribution.find((s) => s.status === "Active");
    const sepStat = analytics.statusDistribution.find((s) => s.status === "Separated");
    expect(activeStat?.count).toBe(3);
    expect(sepStat?.count).toBe(1);

    // Departments: 2 in Engineering, 1 in Human Resources
    const eng = analytics.departmentDistribution.find((d) => d.department === "Engineering");
    const hr = analytics.departmentDistribution.find((d) => d.department === "Human Resources");
    expect(eng?.count).toBe(2);
    expect(hr?.count).toBe(1);

    // Years in service buckets
    expect(analytics.yearsInService).toBeDefined();
    expect(analytics.yearsInService.length).toBeGreaterThanOrEqual(5);
  });

  test("3. Handles empty workspace gracefully with zero counts and empty lists", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    const { emptyAdmin, emptyWs } = await t.run(async (ctx: MutationCtx) => {
      const emptyAdmin = await ctx.db.insert("users", {
        name: "Solo Admin",
        email: "solo@empty.com",
        emailVerificationTime: now,
      });
      const emptyWs = await ctx.db.insert("workspaces", {
        name: "Empty Workspace",
        ownerId: emptyAdmin,
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: emptyWs,
        userId: emptyAdmin,
        role: "admin",
        createdAt: now,
      });
      return { emptyAdmin, emptyWs };
    });

    const analytics = await t
      .withIdentity(as(emptyAdmin))
      .query(api.dashboard.adminAnalytics, {
        workspaceId: emptyWs,
        monthsCount: 6,
      });

    expect(analytics.headcount.active).toBe(0);
    expect(analytics.headcount.total).toBe(0);
    expect(analytics.locationDistribution).toEqual([]);
    expect(analytics.departmentDistribution).toEqual([]);
    expect(analytics.topLeaveTakers).toEqual([]);
    expect(analytics.last6MonthsCTC).toHaveLength(6);
    expect(analytics.last6MonthsCTC.every((m) => m.grossCTC === 0)).toBe(true);
    expect(analytics.hasRealData).toBe(false);
  });
});
